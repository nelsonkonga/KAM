package dev.reunion.group;

import dev.reunion.classroom.ClassGate;
import dev.reunion.clock.AppClock;
import dev.reunion.error.ApiException;
import dev.reunion.error.ErrorCode;
import dev.reunion.notification.ClassAlerts;
import dev.reunion.registry.Registry;
import dev.reunion.registry.RegistryEvent;
import dev.reunion.security.StudentPrincipal;
import dev.reunion.viability.StructuralChangeListener;
import dev.reunion.vote.SuccessionVote;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class GroupService {
    private final JdbcClient jdbc;
    private final ClassGate gate;
    private final Registry registry;
    private final AppClock clock;
    private final StructuralChangeListener structural;
    private final ClassAlerts alerts;
    private final SuccessionVote succession;

    public GroupService(
            JdbcClient jdbc,
            ClassGate gate,
            Registry registry,
            AppClock clock,
            StructuralChangeListener structural,
            ClassAlerts alerts,
            SuccessionVote succession) {
        this.jdbc = jdbc;
        this.gate = gate;
        this.registry = registry;
        this.clock = clock;
        this.structural = structural;
        this.alerts = alerts;
        this.succession = succession;
    }

    public record GroupView(long id, String name, String status, long chiefId, Long attendanceTakerId, int typicalDurationBlocks) {
    }

    @Transactional
    public long propose(StudentPrincipal actor, String name, List<Long> memberIds, Integer typicalDuration) {
        var info = gate.load(actor.classId());
        gate.assertWritable(info);
        if (name == null || name.isBlank()) {
            throw new ApiException(ErrorCode.FORME);
        }
        var members = memberIds == null ? List.<Long>of() : memberIds.stream().distinct().toList();
        if (!members.contains(actor.id())) {
            throw new ApiException(ErrorCode.PARTICIPANTS_INVALIDES);
        }
        for (Long memberId : members) {
            requireClassStudent(actor.classId(), memberId);
        }
        int duration = typicalDuration == null ? 4 : typicalDuration;
        if (duration < 1) {
            throw new ApiException(ErrorCode.FORME);
        }
        long groupId = jdbc.sql("""
                        INSERT INTO project_group (class_id, name, chief_id, status, typical_duration_blocks)
                        VALUES (:classId, :name, :chief, 'proposed', :duration)
                        RETURNING id
                        """)
                .param("classId", actor.classId())
                .param("name", name.trim())
                .param("chief", actor.id())
                .param("duration", duration)
                .query(Long.class)
                .single();
        Instant joined = clock.now();
        for (Long memberId : members) {
            jdbc.sql("""
                            INSERT INTO group_members (group_id, student_id, role, joined_at)
                            VALUES (:groupId, :studentId, :role, :joined)
                            """)
                    .param("groupId", groupId)
                    .param("studentId", memberId)
                    .param("role", memberId == actor.id() ? "chief" : "member")
                    .param("joined", Timestamp.from(joined))
                    .update();
        }
        registry.append(RegistryEvent.GROUP_PROPOSED, actor.id(), actor.classId(), members,
                Map.of("groupId", groupId, "name", name.trim()));
        return groupId;
    }

    @Transactional
    public void validate(StudentPrincipal actor, long groupId) {
        gate.requireAdmin(actor);
        var group = requireGroup(actor.classId(), groupId);
        if (!"proposed".equals(group.status())) {
            throw new ApiException(ErrorCode.FORME);
        }
        jdbc.sql("UPDATE project_group SET status = 'validated', validated_by = :actor WHERE id = :id")
                .param("actor", actor.id()).param("id", groupId).update();
        registry.append(RegistryEvent.GROUP_VALIDATED, actor.id(), actor.classId(), memberIds(groupId),
                Map.of("groupId", groupId));
        structural.onStructuralChange(actor.classId());
    }

    @Transactional
    public void refuse(StudentPrincipal actor, long groupId) {
        gate.requireAdmin(actor);
        var group = requireGroup(actor.classId(), groupId);
        if (!"proposed".equals(group.status())) {
            throw new ApiException(ErrorCode.FORME);
        }
        jdbc.sql("UPDATE project_group SET status = 'refused', validated_by = :actor WHERE id = :id")
                .param("actor", actor.id()).param("id", groupId).update();
        registry.append(RegistryEvent.GROUP_REFUSED, actor.id(), actor.classId(), memberIds(groupId),
                Map.of("groupId", groupId));
    }

    public List<Map<String, Object>> list(StudentPrincipal actor) {
        gate.assertReadable(gate.load(actor.classId()));
        return jdbc.sql("""
                        SELECT g.id, g.name, g.status, g.chief_id, g.attendance_taker_id, g.typical_duration_blocks
                        FROM project_group g
                        WHERE g.class_id = :classId
                          AND (
                            g.status = 'validated'
                            OR g.chief_id = :me
                            OR EXISTS (
                              SELECT 1 FROM group_members m
                              WHERE m.group_id = g.id AND m.student_id = :me AND m.left_at IS NULL
                            )
                          )
                        ORDER BY g.name
                        """)
                .param("classId", actor.classId())
                .param("me", actor.id())
                .query((rs, n) -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", rs.getLong("id"));
                    row.put("name", rs.getString("name"));
                    row.put("status", rs.getString("status"));
                    row.put("chiefId", rs.getLong("chief_id"));
                    row.put("attendanceTakerId", rs.getObject("attendance_taker_id"));
                    row.put("typicalDurationBlocks", rs.getInt("typical_duration_blocks"));
                    return row;
                })
                .list();
    }

    public Map<String, Object> detail(StudentPrincipal actor, long groupId) {
        gate.assertReadable(gate.load(actor.classId()));
        var group = requireGroup(actor.classId(), groupId);
        boolean member = activeRole(groupId, actor.id()) != null;
        boolean admin = gate.isAdmin(actor.classId(), actor.id());
        if (!member && !admin && group.chiefId() != actor.id()) {
            throw new ApiException(ErrorCode.DROITS);
        }
        var body = new LinkedHashMap<String, Object>();
        body.put("id", group.id());
        body.put("name", group.name());
        body.put("status", group.status());
        body.put("chiefId", group.chiefId());
        body.put("attendanceTakerId", group.attendanceTakerId());
        body.put("typicalDurationBlocks", group.typicalDurationBlocks());
        body.put("members", jdbc.sql("""
                        SELECT s.id, s.full_name, m.role
                        FROM group_members m JOIN students s ON s.id = m.student_id
                        WHERE m.group_id = :id AND m.left_at IS NULL
                        ORDER BY s.full_name
                        """)
                .param("id", groupId)
                .query((rs, n) -> Map.of(
                        "id", rs.getLong("id"),
                        "fullName", rs.getString("full_name"),
                        "role", rs.getString("role")))
                .list());
        return body;
    }

    @Transactional
    public void addDeputy(StudentPrincipal actor, long groupId, long studentId) {
        requireChief(actor, groupId);
        if (activeRole(groupId, studentId) == null) {
            throw new ApiException(ErrorCode.PARTICIPANTS_INVALIDES);
        }
        jdbc.sql("UPDATE group_members SET role = 'deputy' WHERE group_id = :g AND student_id = :s AND left_at IS NULL")
                .param("g", groupId).param("s", studentId).update();
        registry.append(RegistryEvent.MEMBER_ROLE_CHANGED, actor.id(), actor.classId(), List.of(actor.id(), studentId),
                Map.of("groupId", groupId, "studentId", studentId, "role", "deputy"));
    }

    @Transactional
    public void removeDeputy(StudentPrincipal actor, long groupId, long studentId) {
        requireChief(actor, groupId);
        jdbc.sql("""
                        UPDATE group_members SET role = 'member'
                        WHERE group_id = :g AND student_id = :s AND role = 'deputy' AND left_at IS NULL
                        """)
                .param("g", groupId).param("s", studentId).update();
        registry.append(RegistryEvent.MEMBER_ROLE_CHANGED, actor.id(), actor.classId(), List.of(actor.id(), studentId),
                Map.of("groupId", groupId, "studentId", studentId, "role", "member"));
    }

    @Transactional
    public void setAttendanceTaker(StudentPrincipal actor, long groupId, Long studentId) {
        requireChief(actor, groupId);
        if (studentId != null && activeRole(groupId, studentId) == null) {
            throw new ApiException(ErrorCode.PARTICIPANTS_INVALIDES);
        }
        jdbc.sql("UPDATE project_group SET attendance_taker_id = :s WHERE id = :g")
                .param("s", studentId).param("g", groupId).update();
        registry.append(RegistryEvent.MEMBER_ROLE_CHANGED, actor.id(), actor.classId(),
                studentId == null ? List.of(actor.id()) : List.of(actor.id(), studentId),
                Map.of("groupId", groupId, "role", "attendance_taker", "studentId", studentId == null ? 0 : studentId));
    }

    @Transactional
    public void designateSuccessor(StudentPrincipal actor, long groupId, long studentId) {
        requireChief(actor, groupId);
        if (studentId == actor.id() || activeRole(groupId, studentId) == null) {
            throw new ApiException(ErrorCode.PARTICIPANTS_INVALIDES);
        }
        jdbc.sql("UPDATE group_members SET role = 'member' WHERE group_id = :g AND student_id = :s AND left_at IS NULL")
                .param("g", groupId).param("s", actor.id()).update();
        jdbc.sql("UPDATE group_members SET role = 'chief' WHERE group_id = :g AND student_id = :s AND left_at IS NULL")
                .param("g", groupId).param("s", studentId).update();
        jdbc.sql("UPDATE project_group SET chief_id = :s WHERE id = :g")
                .param("s", studentId).param("g", groupId).update();
        registry.append(RegistryEvent.CHIEF_DESIGNATED, actor.id(), actor.classId(), List.of(actor.id(), studentId),
                Map.of("groupId", groupId, "chiefId", studentId));
    }

    @Transactional
    public void noteUnreachableChief(StudentPrincipal actor, long groupId) {
        gate.requireAdmin(actor);
        requireGroup(actor.classId(), groupId);
        registry.append(RegistryEvent.CHIEF_UNREACHABLE_NOTED, actor.id(), actor.classId(), memberIds(groupId),
                Map.of("groupId", groupId));
        succession.open(groupId, actor.id());
        alerts.chiefUnreachable(groupId);
    }

    @Transactional
    public void removeMember(StudentPrincipal actor, long groupId, long studentId, String reason) {
        requireChief(actor, groupId);
        if (reason == null || reason.isBlank()) {
            throw new ApiException(ErrorCode.FORME);
        }
        var group = requireGroup(actor.classId(), groupId);
        if (studentId == group.chiefId()) {
            throw new ApiException(ErrorCode.DROITS);
        }
        if (activeRole(groupId, studentId) == null) {
            throw new ApiException(ErrorCode.NOT_FOUND);
        }
        Instant now = clock.now();
        jdbc.sql("""
                        UPDATE group_members SET left_at = :now
                        WHERE group_id = :g AND student_id = :s AND left_at IS NULL
                        """)
                .param("now", Timestamp.from(now)).param("g", groupId).param("s", studentId).update();
        jdbc.sql("UPDATE project_group SET attendance_taker_id = NULL WHERE id = :g AND attendance_taker_id = :s")
                .param("g", groupId).param("s", studentId).update();
        detachFuture(groupId, studentId, reason, now);
        registry.append(RegistryEvent.MEMBER_REMOVED, actor.id(), actor.classId(), List.of(actor.id(), studentId),
                Map.of("groupId", groupId, "studentId", studentId, "reason", reason));
        alerts.memberRemoved(groupId, studentId);
        structural.onStructuralChange(actor.classId());
    }

    @Transactional
    public void departStudent(StudentPrincipal actor, long studentId, Instant effective) {
        gate.requireAdmin(actor);
        requireClassStudent(actor.classId(), studentId);
        if (studentId == gate.load(actor.classId()).ownerId()) {
            throw new ApiException(ErrorCode.DROITS);
        }
        Instant when = effective == null ? clock.now() : effective;
        var chiefs = jdbc.sql("""
                        SELECT DISTINCT g.chief_id
                        FROM group_members m JOIN project_group g ON g.id = m.group_id
                        WHERE m.student_id = :s AND m.left_at IS NULL
                        """)
                .param("s", studentId)
                .query(Long.class)
                .list();
        jdbc.sql("UPDATE students SET active = false, departed_at = :when WHERE id = :id")
                .param("when", Timestamp.from(when)).param("id", studentId).update();
        var groups = jdbc.sql("""
                        SELECT group_id FROM group_members WHERE student_id = :s AND left_at IS NULL
                        """)
                .param("s", studentId).query(Long.class).list();
        for (Long groupId : groups) {
            jdbc.sql("UPDATE group_members SET left_at = :now WHERE group_id = :g AND student_id = :s AND left_at IS NULL")
                    .param("now", Timestamp.from(when)).param("g", groupId).param("s", studentId).update();
            jdbc.sql("UPDATE project_group SET attendance_taker_id = NULL WHERE id = :g AND attendance_taker_id = :s")
                    .param("g", groupId).param("s", studentId).update();
            detachFuture(groupId, studentId, "student_departed", when);
        }
        registry.append(RegistryEvent.STUDENT_DEPARTED, actor.id(), actor.classId(), chiefsPlus(chiefs, studentId, actor.id()),
                Map.of("studentId", studentId, "effectiveAt", when.toString()));
        alerts.studentDeparted(actor.classId(), studentId, chiefs);
        structural.onStructuralChange(actor.classId());
    }

    @Transactional
    public long requestChange(StudentPrincipal actor, Long fromGroupId, long toGroupId) {
        gate.assertWritable(gate.load(actor.classId()));
        var destination = requireGroup(actor.classId(), toGroupId);
        if (!"validated".equals(destination.status())) {
            throw new ApiException(ErrorCode.FORME);
        }
        int memberships = jdbc.sql("""
                        SELECT count(*) FROM group_members m
                        JOIN project_group g ON g.id = m.group_id
                        WHERE m.student_id = :s AND m.left_at IS NULL AND g.status = 'validated'
                        """)
                .param("s", actor.id()).query(Integer.class).single();
        if (memberships > 0 && fromGroupId == null) {
            throw new ApiException(ErrorCode.FORME);
        }
        if (fromGroupId != null && activeRole(fromGroupId, actor.id()) == null) {
            throw new ApiException(ErrorCode.DROITS);
        }
        if (fromGroupId != null && fromGroupId == toGroupId) {
            throw new ApiException(ErrorCode.FORME);
        }
        long id = jdbc.sql("""
                        INSERT INTO group_change_requests (student_id, from_group_id, to_group_id, status)
                        VALUES (:s, :from, :to, 'pending') RETURNING id
                        """)
                .param("s", actor.id()).param("from", fromGroupId).param("to", toGroupId)
                .query(Long.class).single();
        if (fromGroupId != null && chiefId(fromGroupId) == actor.id()) {
            jdbc.sql("""
                            UPDATE group_change_requests
                            SET departure_agreed_at = :now, departure_agreed_by = :s
                            WHERE id = :id
                            """)
                    .param("now", Timestamp.from(clock.now())).param("s", actor.id()).param("id", id).update();
        }
        registry.append(RegistryEvent.GROUP_CHANGE_REQUESTED, actor.id(), actor.classId(),
                List.of(actor.id(), destination.chiefId()),
                Map.of("requestId", id, "toGroupId", toGroupId));
        alerts.groupChangeRequested(id);
        return id;
    }

    public List<Map<String, Object>> listChanges(StudentPrincipal actor) {
        gate.assertReadable(gate.load(actor.classId()));
        return jdbc.sql("""
                        SELECT r.id, r.student_id, s.full_name, r.from_group_id, src.name AS from_name,
                               r.to_group_id, dest.name AS to_name, r.status,
                               (r.departure_agreed_at IS NOT NULL) AS departure_agreed,
                               (r.arrival_agreed_at IS NOT NULL) AS arrival_agreed
                        FROM group_change_requests r
                        JOIN students s ON s.id = r.student_id
                        JOIN project_group dest ON dest.id = r.to_group_id
                        LEFT JOIN project_group src ON src.id = r.from_group_id
                        WHERE dest.class_id = :classId
                          AND (
                            r.student_id = :me
                            OR dest.chief_id = :me
                            OR src.chief_id = :me
                            OR (
                              CAST(:admin AS boolean)
                              AND EXISTS (
                                SELECT 1 FROM admin_grants g
                                WHERE g.class_id = dest.class_id AND g.student_id = :me AND g.revoked_at IS NULL
                              )
                            )
                          )
                        ORDER BY r.id DESC
                        """)
                .param("classId", actor.classId())
                .param("me", actor.id())
                .param("admin", gate.isAdmin(actor.classId(), actor.id()))
                .query((rs, n) -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", rs.getLong("id"));
                    row.put("studentId", rs.getLong("student_id"));
                    row.put("studentName", rs.getString("full_name"));
                    row.put("fromGroupId", rs.getObject("from_group_id"));
                    row.put("fromGroupName", rs.getString("from_name"));
                    row.put("toGroupId", rs.getLong("to_group_id"));
                    row.put("toGroupName", rs.getString("to_name"));
                    row.put("status", rs.getString("status"));
                    row.put("departureAgreed", rs.getBoolean("departure_agreed"));
                    row.put("arrivalAgreed", rs.getBoolean("arrival_agreed"));
                    return row;
                })
                .list();
    }

    public Map<String, Object> changeDetail(StudentPrincipal actor, long requestId) {
        var request = loadRequest(requestId);
        var destination = requireGroup(actor.classId(), request.toGroupId);
        boolean involved = actor.id() == request.studentId
                || actor.id() == destination.chiefId()
                || (request.fromGroupId != null && actor.id() == chiefId(request.fromGroupId))
                || gate.isAdmin(actor.classId(), actor.id());
        if (!involved) {
            throw new ApiException(ErrorCode.DROITS);
        }
        var body = new LinkedHashMap<String, Object>();
        body.put("id", request.id);
        body.put("studentId", request.studentId);
        body.put("fromGroupId", request.fromGroupId);
        body.put("toGroupId", request.toGroupId);
        body.put("status", request.status);
        body.put("departureAgreed", request.departureAgreed);
        body.put("arrivalAgreed", request.arrivalAgreed);
        body.put("conflicts", conflicts(request.studentId, request.toGroupId));
        return body;
    }

    @Transactional
    public void agreeDeparture(StudentPrincipal actor, long requestId) {
        var request = loadRequest(requestId);
        if (request.fromGroupId == null || chiefId(request.fromGroupId) != actor.id()) {
            throw new ApiException(ErrorCode.DROITS);
        }
        jdbc.sql("""
                        UPDATE group_change_requests
                        SET departure_agreed_at = :now, departure_agreed_by = :s
                        WHERE id = :id AND status = 'pending'
                        """)
                .param("now", Timestamp.from(clock.now())).param("s", actor.id()).param("id", requestId).update();
    }

    @Transactional
    public void agreeArrival(StudentPrincipal actor, long requestId) {
        var request = loadRequest(requestId);
        if (chiefId(request.toGroupId) != actor.id()) {
            throw new ApiException(ErrorCode.DROITS);
        }
        jdbc.sql("""
                        UPDATE group_change_requests
                        SET arrival_agreed_at = :now, arrival_agreed_by = :s
                        WHERE id = :id AND status = 'pending'
                        """)
                .param("now", Timestamp.from(clock.now())).param("s", actor.id()).param("id", requestId).update();
    }

    @Transactional
    public void confirmChange(StudentPrincipal actor, long requestId) {
        var request = loadRequest(requestId);
        if (request.studentId != actor.id() || !"pending".equals(request.status)) {
            throw new ApiException(ErrorCode.DROITS);
        }
        if (!request.arrivalAgreed || (request.fromGroupId != null && !request.departureAgreed)) {
            throw new ApiException(ErrorCode.DROITS);
        }
        lockStudent(actor.id());
        var overlaps = conflicts(actor.id(), request.toGroupId);
        Instant now = clock.now();
        if (request.fromGroupId != null) {
            jdbc.sql("UPDATE group_members SET left_at = :now WHERE group_id = :g AND student_id = :s AND left_at IS NULL")
                    .param("now", Timestamp.from(now)).param("g", request.fromGroupId).param("s", actor.id()).update();
            detachFuture(request.fromGroupId, actor.id(), "group_change", now);
        }
        jdbc.sql("""
                        INSERT INTO group_members (group_id, student_id, role, joined_at)
                        VALUES (:g, :s, 'member', :now)
                        """)
                .param("g", request.toGroupId).param("s", actor.id()).param("now", Timestamp.from(now)).update();
        for (var conflict : overlaps) {
            long meetingId = ((Number) conflict.get("meetingId")).longValue();
            jdbc.sql("""
                            INSERT INTO meeting_participants (meeting_id, student_id, conflict_accepted)
                            VALUES (:m, :s, true)
                            ON CONFLICT (meeting_id, student_id)
                            DO UPDATE SET conflict_accepted = true, removed_at = NULL
                            """)
                    .param("m", meetingId).param("s", actor.id()).update();
            registry.append(RegistryEvent.CONFLICT_ACCEPTED, actor.id(), actor.classId(), List.of(actor.id()),
                    Map.of("meetingId", meetingId, "studentId", actor.id()));
        }
        jdbc.sql("""
                        UPDATE group_change_requests
                        SET status = 'accepted', student_confirmed_at = :now, decided_at = :now
                        WHERE id = :id
                        """)
                .param("now", Timestamp.from(now)).param("id", requestId).update();
        registry.append(RegistryEvent.GROUP_CHANGE_ACCEPTED, actor.id(), actor.classId(), List.of(actor.id()),
                Map.of("requestId", requestId, "toGroupId", request.toGroupId));
        structural.onStructuralChange(actor.classId());
    }

    private List<Map<String, Object>> conflicts(long studentId, long toGroupId) {
        return jdbc.sql("""
                        SELECT m.id, m.starts_at, m.ends_at, g.name AS group_name
                        FROM meeting m
                        JOIN project_group g ON g.id = m.group_id
                        WHERE m.group_id = :groupId
                          AND m.status = 'announced'
                          AND m.ends_at > :now
                          AND EXISTS (
                            SELECT 1
                            FROM meeting_participants mp
                            JOIN meeting mine ON mine.id = mp.meeting_id
                            WHERE mp.student_id = :student
                              AND mp.active
                              AND mine.status <> 'cancelled'
                              AND mine.starts_at < m.ends_at
                              AND m.starts_at < mine.ends_at
                          )
                        ORDER BY m.starts_at
                        """)
                .param("groupId", toGroupId)
                .param("student", studentId)
                .param("now", Timestamp.from(clock.now()))
                .query((rs, n) -> Map.<String, Object>of(
                        "meetingId", rs.getLong("id"),
                        "startsAt", rs.getTimestamp("starts_at").toInstant().toString(),
                        "endsAt", rs.getTimestamp("ends_at").toInstant().toString(),
                        "groupName", rs.getString("group_name")))
                .list();
    }

    private void detachFuture(long groupId, long studentId, String reason, Instant now) {
        jdbc.sql("""
                        UPDATE meeting_participants mp
                        SET removed_at = :now, removal_reason = :reason
                        FROM meeting m
                        WHERE mp.meeting_id = m.id
                          AND mp.student_id = :student
                          AND mp.removed_at IS NULL
                          AND m.group_id = :groupId
                          AND m.status = 'announced'
                          AND m.starts_at > :now
                        """)
                .param("now", Timestamp.from(now))
                .param("reason", reason)
                .param("student", studentId)
                .param("groupId", groupId)
                .update();
    }

    private void lockStudent(long studentId) {
        jdbc.sql("SELECT id FROM students WHERE id = :id FOR UPDATE").param("id", studentId).query(Long.class).single();
    }

    private void requireChief(StudentPrincipal actor, long groupId) {
        gate.assertWritable(gate.load(actor.classId()));
        var group = requireGroup(actor.classId(), groupId);
        if (!"validated".equals(group.status()) || group.chiefId() != actor.id()) {
            throw new ApiException(ErrorCode.DROITS);
        }
    }

    private GroupView requireGroup(long classId, long groupId) {
        return jdbc.sql("""
                        SELECT id, name, status, chief_id, attendance_taker_id, typical_duration_blocks
                        FROM project_group WHERE id = :id AND class_id = :classId
                        """)
                .param("id", groupId)
                .param("classId", classId)
                .query((rs, n) -> new GroupView(
                        rs.getLong("id"),
                        rs.getString("name"),
                        rs.getString("status"),
                        rs.getLong("chief_id"),
                        (Long) rs.getObject("attendance_taker_id"),
                        rs.getInt("typical_duration_blocks")))
                .optional()
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
    }

    private long chiefId(long groupId) {
        return jdbc.sql("SELECT chief_id FROM project_group WHERE id = :id").param("id", groupId).query(Long.class).single();
    }

    private String activeRole(long groupId, long studentId) {
        return jdbc.sql("""
                        SELECT role FROM group_members
                        WHERE group_id = :g AND student_id = :s AND left_at IS NULL
                        """)
                .param("g", groupId).param("s", studentId)
                .query(String.class).optional().orElse(null);
    }

    private List<Long> memberIds(long groupId) {
        return jdbc.sql("SELECT student_id FROM group_members WHERE group_id = :g AND left_at IS NULL")
                .param("g", groupId).query(Long.class).list();
    }

    private void requireClassStudent(long classId, long studentId) {
        boolean ok = jdbc.sql("SELECT 1 FROM students WHERE id = :id AND class_id = :classId AND active")
                .param("id", studentId).param("classId", classId)
                .query(Integer.class).optional().isPresent();
        if (!ok) {
            throw new ApiException(ErrorCode.PARTICIPANTS_INVALIDES);
        }
    }

    private Change loadRequest(long id) {
        return jdbc.sql("""
                        SELECT id, student_id, from_group_id, to_group_id, status,
                               departure_agreed_at IS NOT NULL AS departure_agreed,
                               arrival_agreed_at IS NOT NULL AS arrival_agreed
                        FROM group_change_requests WHERE id = :id
                        """)
                .param("id", id)
                .query((rs, n) -> new Change(
                        rs.getLong("id"),
                        rs.getLong("student_id"),
                        (Long) rs.getObject("from_group_id"),
                        rs.getLong("to_group_id"),
                        rs.getString("status"),
                        rs.getBoolean("departure_agreed"),
                        rs.getBoolean("arrival_agreed")))
                .optional()
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
    }

    private static List<Long> chiefsPlus(List<Long> chiefs, long studentId, long actorId) {
        var ids = new ArrayList<Long>(chiefs);
        ids.add(studentId);
        ids.add(actorId);
        return ids;
    }

    private record Change(long id, long studentId, Long fromGroupId, long toGroupId, String status,
                          boolean departureAgreed, boolean arrivalAgreed) {
    }
}
