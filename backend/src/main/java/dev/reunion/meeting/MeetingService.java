package dev.reunion.meeting;

import dev.reunion.classroom.ClassGate;
import dev.reunion.clock.AppClock;
import dev.reunion.error.ApiException;
import dev.reunion.error.ErrorCode;
import dev.reunion.notification.MeetingNotifications;
import dev.reunion.registry.Registry;
import dev.reunion.registry.RegistryEvent;
import dev.reunion.security.StudentPrincipal;
import dev.reunion.time.TimeRules;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class MeetingService {
    private final JdbcClient jdbc;
    private final ClassGate gate;
    private final Registry registry;
    private final AppClock clock;
    private final MeetingNotifications notifications;

    public MeetingService(JdbcClient jdbc, ClassGate gate, Registry registry, AppClock clock, MeetingNotifications notifications) {
        this.jdbc = jdbc;
        this.gate = gate;
        this.registry = registry;
        this.clock = clock;
        this.notifications = notifications;
    }

    public record Draft(
            long groupId,
            List<Long> participantIds,
            Instant startsAt,
            Instant endsAt,
            String title,
            String description,
            String meetingType,
            String location,
            boolean urgent,
            String urgencyReason,
            boolean intermediateReminder,
            boolean finalReminder
    ) {
    }

    public List<Map<String, String>> freeSlots(StudentPrincipal actor, Draft draft, Long exceptMeetingId) {
        var info = gate.load(actor.classId());
        gate.assertReadable(info);
        requireAnnouncer(actor, draft.groupId(), draft.urgent());
        var participants = cleanParticipants(draft.groupId(), draft.participantIds());
        int duration = durationBlocks(draft.startsAt(), draft.endsAt(), info.zone());
        return toSlots(TimeRules.freeSlots(
                info.zone(),
                clock.now(),
                info.delayBlocks(),
                draft.urgent(),
                duration,
                courses(actor.classId()),
                busy(participants, clock.now(), clock.now().plus(Duration.ofDays(14)), exceptMeetingId),
                14));
    }

    public Map<String, Object> emergencyStatus(StudentPrincipal actor, long groupId) {
        var info = gate.load(actor.classId());
        gate.assertReadable(info);
        requireAnnouncer(actor, groupId, true);
        int used = emergencyCount(groupId, clock.now(), info.zone());
        int quota = info.emergencyQuota();
        return Map.of("used", used, "quota", quota, "remaining", Math.max(0, quota - used));
    }

    @Transactional
    public Map<String, Object> announce(StudentPrincipal actor, Draft draft) {
        return create(actor, draft, null);
    }

    @Transactional
    public Map<String, Object> move(StudentPrincipal actor, long meetingId, Draft draft, String reason) {
        if (reason == null || reason.isBlank()) {
            throw new ApiException(ErrorCode.FORME);
        }
        var existing = requireVisible(actor, meetingId);
        requireAnnouncer(actor, existing.groupId, false);
        markCancelled(existing.id, "moved");
        var created = create(actor, draft, existing.id);
        registry.append(RegistryEvent.MEETING_MOVED, actor.id(), actor.classId(), existing.participantIds,
                Map.of("fromMeetingId", existing.id, "toMeetingId", created.get("id"), "reason", reason));
        notifications.meetingMoved(existing.id, ((Number) created.get("id")).longValue());
        return created;
    }

    @Transactional
    public void cancel(StudentPrincipal actor, long meetingId, String reason) {
        if (reason == null || reason.isBlank()) {
            throw new ApiException(ErrorCode.FORME);
        }
        var existing = requireVisible(actor, meetingId);
        requireAnnouncer(actor, existing.groupId, false);
        if (!"announced".equals(existing.status)) {
            throw new ApiException(ErrorCode.FORME);
        }
        markCancelled(existing.id, reason);
        registry.append(RegistryEvent.MEETING_CANCELLED, actor.id(), actor.classId(), existing.participantIds,
                Map.of("meetingId", meetingId, "reason", reason));
        notifications.meetingCancelled(meetingId);
    }

    @Transactional
    public void addParticipant(StudentPrincipal actor, long meetingId, long studentId) {
        var info = gate.load(actor.classId());
        gate.assertWritable(info);
        var meeting = requireVisible(actor, meetingId);
        requireAnnouncer(actor, meeting.groupId, false);
        if (!"announced".equals(meeting.status)) {
            throw new ApiException(ErrorCode.FORME);
        }
        if (!isActiveMember(meeting.groupId, studentId)) {
            throw new ApiException(ErrorCode.PARTICIPANTS_INVALIDES);
        }
        lockStudents(List.of(studentId));
        if (!meeting.urgent && Duration.between(clock.now(), meeting.startsAt).toMinutes() < (long) info.delayBlocks() * 15) {
            throw refusal(ErrorCode.DELAI, Map.of(), info, List.of(studentId), meeting.startsAt, meeting.endsAt, meeting.urgent, null);
        }
        var conflicts = conflicts(List.of(studentId), meeting.startsAt, meeting.endsAt, meeting.id);
        if (!conflicts.isEmpty()) {
            throw refusal(ErrorCode.CONFLIT, Map.of("conflicts", conflicts), info, List.of(studentId), meeting.startsAt, meeting.endsAt, meeting.urgent, null);
        }
        jdbc.sql("INSERT INTO meeting_participants (meeting_id, student_id) VALUES (:m, :s)")
                .param("m", meetingId).param("s", studentId).update();
        registry.append(RegistryEvent.PARTICIPANT_ADDED, actor.id(), actor.classId(), List.of(studentId, actor.id()),
                Map.of("meetingId", meetingId, "studentId", studentId));
        notifications.participantAdded(meetingId, studentId);
    }

    @Transactional
    public void removeParticipant(StudentPrincipal actor, long meetingId, long studentId, String reason) {
        gate.assertWritable(gate.load(actor.classId()));
        var meeting = requireVisible(actor, meetingId);
        requireAnnouncer(actor, meeting.groupId, false);
        if (reason == null || reason.isBlank()) {
            throw new ApiException(ErrorCode.FORME);
        }
        int updated = jdbc.sql("""
                        UPDATE meeting_participants
                        SET removed_at = :now, removal_reason = :reason
                        WHERE meeting_id = :m AND student_id = :s AND removed_at IS NULL
                        """)
                .param("now", Timestamp.from(clock.now()))
                .param("reason", reason)
                .param("m", meetingId)
                .param("s", studentId)
                .update();
        if (updated == 0) {
            throw new ApiException(ErrorCode.NOT_FOUND);
        }
        registry.append(RegistryEvent.PARTICIPANT_REMOVED, actor.id(), actor.classId(), List.of(studentId, actor.id()),
                Map.of("meetingId", meetingId, "studentId", studentId, "reason", reason));
        notifications.participantRemoved(meetingId, studentId);
    }

    public Map<String, Object> detail(StudentPrincipal actor, long meetingId) {
        gate.assertReadable(gate.load(actor.classId()));
        var meeting = requireVisible(actor, meetingId);
        var body = new LinkedHashMap<String, Object>();
        body.put("id", meeting.id);
        body.put("groupId", meeting.groupId);
        body.put("groupName", meeting.groupName);
        body.put("organizerId", meeting.organizerId);
        body.put("startsAt", meeting.startsAt.toString());
        body.put("endsAt", meeting.endsAt.toString());
        body.put("title", meeting.title);
        body.put("description", meeting.description);
        body.put("status", meeting.status);
        body.put("meetingType", meeting.meetingType);
        body.put("location", meeting.location);
        body.put("urgent", meeting.urgent);
        body.put("participantIds", meeting.participantIds);
        return body;
    }

    public List<Map<String, Object>> busy(StudentPrincipal actor, Instant from, Instant to) {
        gate.assertReadable(gate.load(actor.classId()));
        return jdbc.sql("""
                        SELECT starts_at, ends_at, group_name
                        FROM v_busy_slots
                        WHERE starts_at < :to AND ends_at > :from
                        ORDER BY starts_at
                        """)
                .param("from", Timestamp.from(from))
                .param("to", Timestamp.from(to))
                .query((rs, n) -> Map.<String, Object>of(
                        "startsAt", rs.getTimestamp("starts_at").toInstant().toString(),
                        "endsAt", rs.getTimestamp("ends_at").toInstant().toString(),
                        "groupName", rs.getString("group_name")))
                .list();
    }

    public Map<String, Object> agenda(StudentPrincipal actor, Instant from, Instant to) {
        var info = gate.load(actor.classId());
        gate.assertReadable(info);
        var courses = jdbc.sql("""
                        SELECT day_of_week, start_block, end_block, label
                        FROM timetable_block WHERE class_id = :id ORDER BY day_of_week, start_block
                        """)
                .param("id", actor.classId())
                .query((rs, n) -> Map.<String, Object>of(
                        "dayOfWeek", rs.getInt(1),
                        "startBlock", rs.getInt(2),
                        "endBlock", rs.getInt(3),
                        "label", rs.getString(4)))
                .list();
        var mine = jdbc.sql("""
                        SELECT m.id, m.starts_at, m.ends_at, m.title, g.name AS group_name, m.status
                        FROM meeting m
                        JOIN meeting_participants mp ON mp.meeting_id = m.id
                        JOIN project_group g ON g.id = m.group_id
                        WHERE mp.student_id = :me AND mp.removed_at IS NULL
                          AND m.starts_at < :to AND m.ends_at > :from
                        ORDER BY m.starts_at
                        """)
                .param("me", actor.id())
                .param("from", Timestamp.from(from))
                .param("to", Timestamp.from(to))
                .query((rs, n) -> Map.<String, Object>of(
                        "id", rs.getLong("id"),
                        "startsAt", rs.getTimestamp("starts_at").toInstant().toString(),
                        "endsAt", rs.getTimestamp("ends_at").toInstant().toString(),
                        "title", rs.getString("title"),
                        "groupName", rs.getString("group_name"),
                        "status", rs.getString("status")))
                .list();
        return Map.of("courses", courses, "meetings", mine, "busy", busy(actor, from, to), "timezone", info.zone().getId());
    }

    private Map<String, Object> create(StudentPrincipal actor, Draft draft, Long replacingId) {
        var info = gate.load(actor.classId());
        gate.assertWritable(info);
        requireAnnouncer(actor, draft.groupId(), draft.urgent());
        var participants = cleanParticipants(draft.groupId(), draft.participantIds());
        Instant now = clock.now();
        if (draft.startsAt() == null || draft.endsAt() == null || !draft.endsAt().isAfter(draft.startsAt())) {
            throw refusal(ErrorCode.FORME, Map.of(), info, participants, draft.startsAt(), draft.endsAt(), draft.urgent(), replacingId);
        }
        if (draft.startsAt().isBefore(now)) {
            throw refusal(ErrorCode.FORME, Map.of(), info, participants, draft.startsAt(), draft.endsAt(), draft.urgent(), replacingId);
        }
        if (!TimeRules.aligned(draft.startsAt(), info.zone()) || !TimeRules.aligned(draft.endsAt(), info.zone())) {
            throw refusal(ErrorCode.FORME, Map.of(), info, participants, draft.startsAt(), draft.endsAt(), draft.urgent(), replacingId);
        }
        if (draft.title() == null || draft.title().isBlank()
                || draft.location() == null || draft.location().isBlank()
                || (!"in_person".equals(draft.meetingType()) && !"online".equals(draft.meetingType()))) {
            throw refusal(ErrorCode.FORME, Map.of(), info, participants, draft.startsAt(), draft.endsAt(), draft.urgent(), replacingId);
        }
        if (!draft.urgent() && Duration.between(now, draft.startsAt()).toMinutes() < (long) info.delayBlocks() * TimeRules.BLOCK_MINUTES) {
            throw refusal(ErrorCode.DELAI, Map.of(), info, participants, draft.startsAt(), draft.endsAt(), false, replacingId);
        }
        if (TimeRules.rangeHitsCourse(draft.startsAt(), draft.endsAt(), info.zone(), courses(actor.classId()))) {
            throw refusal(ErrorCode.COURS, Map.of(), info, participants, draft.startsAt(), draft.endsAt(), draft.urgent(), replacingId);
        }
        if (draft.urgent()) {
            if (draft.urgencyReason() == null || draft.urgencyReason().isBlank()) {
                throw new ApiException(ErrorCode.FORME);
            }
            int used = emergencyCount(draft.groupId(), now, info.zone());
            if (used >= info.emergencyQuota()) {
                throw refusal(ErrorCode.QUOTA, Map.of("used", used, "quota", info.emergencyQuota()), info, participants, draft.startsAt(), draft.endsAt(), true, replacingId);
            }
        }
        lockStudents(participants);
        var found = conflicts(participants, draft.startsAt(), draft.endsAt(), replacingId);
        if (!found.isEmpty()) {
            throw refusal(ErrorCode.CONFLIT, Map.of("conflicts", found), info, participants, draft.startsAt(), draft.endsAt(), draft.urgent(), replacingId);
        }
        long meetingId = jdbc.sql("""
                        INSERT INTO meeting (
                          group_id, organizer_id, starts_at, ends_at, title, description, status, announced_at,
                          meeting_type, location, urgent, urgency_reason, intermediate_reminder, final_reminder)
                        VALUES (
                          :groupId, :organizer, :starts, :ends, :title, :description, 'announced', :now,
                          :type, :location, :urgent, :reason, :intermediate, :final)
                        RETURNING id
                        """)
                .param("groupId", draft.groupId())
                .param("organizer", actor.id())
                .param("starts", Timestamp.from(draft.startsAt()))
                .param("ends", Timestamp.from(draft.endsAt()))
                .param("title", draft.title().trim())
                .param("description", draft.description() == null ? "" : draft.description())
                .param("now", Timestamp.from(now))
                .param("type", draft.meetingType())
                .param("location", draft.location().trim())
                .param("urgent", draft.urgent())
                .param("reason", draft.urgent() ? draft.urgencyReason() : null)
                .param("intermediate", draft.intermediateReminder())
                .param("final", draft.finalReminder())
                .query(Long.class)
                .single();
        for (Long participant : participants) {
            jdbc.sql("INSERT INTO meeting_participants (meeting_id, student_id) VALUES (:m, :s)")
                    .param("m", meetingId).param("s", participant).update();
        }
        registry.append(RegistryEvent.MEETING_ANNOUNCED, actor.id(), actor.classId(), participants,
                Map.of("meetingId", meetingId, "groupId", draft.groupId(), "urgent", draft.urgent()));
        if (replacingId == null) {
            notifications.meetingAnnounced(meetingId);
        }
        return Map.of("id", meetingId, "startsAt", draft.startsAt().toString(), "endsAt", draft.endsAt().toString());
    }

    private ApiException refusal(ErrorCode code, Map<String, Object> extra, ClassGate.ClassInfo info, List<Long> participants,
                                 Instant start, Instant end, boolean urgent, Long exceptMeetingId) {
        var body = new LinkedHashMap<String, Object>(extra);
        int duration = 1;
        if (start != null && end != null && end.isAfter(start)) {
            duration = (int) Duration.between(start, end).toMinutes() / TimeRules.BLOCK_MINUTES;
        }
        if (duration < 1) {
            duration = 1;
        }
        body.put("freeSlots", toSlots(TimeRules.freeSlots(
                info.zone(), clock.now(), info.delayBlocks(), urgent, duration,
                courses(info.id()), busy(participants, clock.now(), clock.now().plus(Duration.ofDays(14)), exceptMeetingId), 14)));
        return new ApiException(code, body);
    }

    private void markCancelled(long meetingId, String reason) {
        jdbc.sql("""
                        UPDATE meeting
                        SET status = 'cancelled', cancellation_reason = :reason, cancelled_at = :now
                        WHERE id = :id
                        """)
                .param("reason", reason)
                .param("now", Timestamp.from(clock.now()))
                .param("id", meetingId)
                .update();
    }

    private void lockStudents(List<Long> ids) {
        for (Long id : ids.stream().distinct().sorted().toList()) {
            jdbc.sql("SELECT id FROM students WHERE id = :id FOR UPDATE")
                    .param("id", id).query(Long.class).single();
        }
    }

    private List<Map<String, Object>> conflicts(List<Long> participants, Instant start, Instant end, Long exceptMeeting) {
        if (participants.isEmpty() || start == null || end == null) {
            return List.of();
        }
        return jdbc.sql("""
                        SELECT s.id AS student_id, s.full_name, m.starts_at, m.ends_at, g.name AS group_name
                        FROM meeting_participants mp
                        JOIN meeting m ON m.id = mp.meeting_id
                        JOIN project_group g ON g.id = m.group_id
                        JOIN students s ON s.id = mp.student_id
                        WHERE mp.student_id IN (:ids)
                          AND mp.active
                          AND m.status <> 'cancelled'
                          AND m.starts_at < :end
                          AND :start < m.ends_at
                          AND (CAST(:except AS bigint) IS NULL OR m.id <> CAST(:except AS bigint))
                        ORDER BY s.id, m.starts_at
                        """)
                .param("ids", participants)
                .param("start", Timestamp.from(start))
                .param("end", Timestamp.from(end))
                .param("except", exceptMeeting)
                .query((rs, n) -> Map.<String, Object>of(
                        "studentId", rs.getLong("student_id"),
                        "studentName", rs.getString("full_name"),
                        "startsAt", rs.getTimestamp("starts_at").toInstant().toString(),
                        "endsAt", rs.getTimestamp("ends_at").toInstant().toString(),
                        "groupName", rs.getString("group_name")))
                .list();
    }

    private int emergencyCount(long groupId, Instant now, java.time.ZoneId zone) {
        var start = TimeRules.weekStart(now, zone);
        var end = start.plusDays(7);
        return jdbc.sql("""
                        SELECT count(*) FROM meeting
                        WHERE group_id = :groupId AND urgent
                          AND announced_at >= :start AND announced_at < :end
                          AND NOT (
                            status = 'cancelled'
                            AND cancelled_at < starts_at - interval '30 minutes'
                          )
                        """)
                .param("groupId", groupId)
                .param("start", Timestamp.from(start.toInstant()))
                .param("end", Timestamp.from(end.toInstant()))
                .query(Integer.class)
                .single();
    }

    private List<Long> cleanParticipants(long groupId, List<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            throw new ApiException(ErrorCode.PARTICIPANTS_INVALIDES);
        }
        var distinct = ids.stream().distinct().toList();
        for (Long id : distinct) {
            if (!isActiveMember(groupId, id)) {
                throw new ApiException(ErrorCode.PARTICIPANTS_INVALIDES);
            }
        }
        return distinct;
    }

    private boolean isActiveMember(long groupId, long studentId) {
        return jdbc.sql("""
                        SELECT 1 FROM group_members
                        WHERE group_id = :g AND student_id = :s AND left_at IS NULL
                        """)
                .param("g", groupId).param("s", studentId)
                .query(Integer.class).optional().isPresent();
    }

    private void requireAnnouncer(StudentPrincipal actor, long groupId, boolean urgent) {
        var role = jdbc.sql("""
                        SELECT g.status, m.role
                        FROM project_group g
                        LEFT JOIN group_members m ON m.group_id = g.id AND m.student_id = :me AND m.left_at IS NULL
                        WHERE g.id = :groupId AND g.class_id = :classId
                        """)
                .param("me", actor.id())
                .param("groupId", groupId)
                .param("classId", actor.classId())
                .query((rs, n) -> new String[]{rs.getString("status"), rs.getString("role")})
                .optional()
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        boolean chief = "chief".equals(role[1]);
        boolean deputy = "deputy".equals(role[1]);
        if (!"validated".equals(role[0]) || (urgent ? !chief : !(chief || deputy))) {
            throw new ApiException(ErrorCode.DROITS);
        }
    }

    private MeetingRow requireVisible(StudentPrincipal actor, long meetingId) {
        var row = jdbc.sql("""
                        SELECT m.id, m.group_id, g.name AS group_name, g.class_id, m.organizer_id, m.starts_at, m.ends_at,
                               m.title, m.description, m.status, m.meeting_type, m.location, m.urgent
                        FROM meeting m JOIN project_group g ON g.id = m.group_id
                        WHERE m.id = :id
                        """)
                .param("id", meetingId)
                .query((rs, n) -> new MeetingRow(
                        rs.getLong("id"),
                        rs.getLong("group_id"),
                        rs.getString("group_name"),
                        rs.getLong("class_id"),
                        rs.getLong("organizer_id"),
                        rs.getTimestamp("starts_at").toInstant(),
                        rs.getTimestamp("ends_at").toInstant(),
                        rs.getString("title"),
                        rs.getString("description"),
                        rs.getString("status"),
                        rs.getString("meeting_type"),
                        rs.getString("location"),
                        rs.getBoolean("urgent"),
                        List.of()))
                .optional()
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        if (row.classId != actor.classId()) {
            throw new ApiException(ErrorCode.NOT_FOUND);
        }
        boolean member = isActiveMember(row.groupId, actor.id());
        if (!member) {
            throw new ApiException(ErrorCode.DROITS);
        }
        var participants = jdbc.sql("""
                        SELECT student_id FROM meeting_participants
                        WHERE meeting_id = :id AND removed_at IS NULL ORDER BY student_id
                        """)
                .param("id", meetingId).query(Long.class).list();
        return new MeetingRow(row.id, row.groupId, row.groupName, row.classId, row.organizerId, row.startsAt, row.endsAt,
                row.title, row.description, row.status, row.meetingType, row.location, row.urgent, participants);
    }

    private List<TimeRules.CourseBlock> courses(long classId) {
        return jdbc.sql("SELECT day_of_week, start_block, end_block FROM timetable_block WHERE class_id = :id")
                .param("id", classId)
                .query((rs, n) -> new TimeRules.CourseBlock(rs.getInt(1), rs.getInt(2), rs.getInt(3)))
                .list();
    }

    private List<TimeRules.Interval> busy(List<Long> participants, Instant from, Instant to, Long exceptMeeting) {
        if (participants.isEmpty()) {
            return List.of();
        }
        return jdbc.sql("""
                        SELECT m.starts_at, m.ends_at
                        FROM meeting_participants mp
                        JOIN meeting m ON m.id = mp.meeting_id
                        WHERE mp.student_id IN (:ids)
                          AND mp.active
                          AND m.status <> 'cancelled'
                          AND m.ends_at > :from AND m.starts_at < :to
                          AND (CAST(:except AS bigint) IS NULL OR m.id <> CAST(:except AS bigint))
                        """)
                .param("ids", participants)
                .param("from", Timestamp.from(from))
                .param("to", Timestamp.from(to))
                .param("except", exceptMeeting)
                .query((rs, n) -> new TimeRules.Interval(rs.getTimestamp(1).toInstant(), rs.getTimestamp(2).toInstant()))
                .list();
    }

    private static int durationBlocks(Instant start, Instant end, java.time.ZoneId zone) {
        if (start == null || end == null) {
            return 4;
        }
        long minutes = Duration.between(start, end).toMinutes();
        if (minutes <= 0 || minutes % TimeRules.BLOCK_MINUTES != 0) {
            return 4;
        }
        return (int) (minutes / TimeRules.BLOCK_MINUTES);
    }

    private static List<Map<String, String>> toSlots(List<TimeRules.Interval> slots) {
        var out = new ArrayList<Map<String, String>>();
        for (var slot : slots) {
            out.add(Map.of("startsAt", slot.start().toString(), "endsAt", slot.end().toString()));
        }
        return out;
    }

    private record MeetingRow(
            long id, long groupId, String groupName, long classId, long organizerId,
            Instant startsAt, Instant endsAt, String title, String description, String status,
            String meetingType, String location, boolean urgent, List<Long> participantIds) {
    }
}
