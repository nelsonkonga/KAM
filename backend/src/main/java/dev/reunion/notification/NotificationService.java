package dev.reunion.notification;

import dev.reunion.classroom.ClassGate;
import dev.reunion.clock.AppClock;
import dev.reunion.error.ApiException;
import dev.reunion.error.ErrorCode;
import dev.reunion.registry.Registry;
import dev.reunion.registry.RegistryEvent;
import dev.reunion.security.StudentPrincipal;
import dev.reunion.text.Texts;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;

@Service
public class NotificationService implements MeetingNotifications, ClassAlerts, VoteNotifications {
    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);
    private static final Duration[] BACKOFF = {Duration.ofMinutes(1), Duration.ofMinutes(5), Duration.ofMinutes(15)};

    private final JdbcClient jdbc;
    private final Registry registry;
    private final AppClock clock;
    private final Texts texts;
    private final EmailSender email;
    private final PushGateway push;
    private final ClassGate gate;
    private final TransactionTemplate transactions;

    public NotificationService(
            JdbcClient jdbc,
            Registry registry,
            AppClock clock,
            Texts texts,
            EmailSender email,
            PushGateway push,
            ClassGate gate,
            PlatformTransactionManager transactions) {
        this.jdbc = jdbc;
        this.registry = registry;
        this.clock = clock;
        this.texts = texts;
        this.email = email;
        this.push = push;
        this.gate = gate;
        this.transactions = new TransactionTemplate(transactions);
    }

    @Override
    @Transactional
    public void meetingAnnounced(long meetingId) {
        var meeting = meeting(meetingId);
        var plan = NotificationPlan.plan(
                clock.now(),
                meeting.startsAt,
                Duration.ofMinutes((long) meeting.delayBlocks * 15),
                Duration.ofMinutes(meeting.reminderMinutes),
                meeting.urgent,
                meeting.intermediate,
                meeting.fin);
        for (Person person : participants(meetingId)) {
            deliver(meeting.classId, meetingId, null, person, "announcement", plan.announcement(),
                    "email.meeting.announcement", args(meeting, person));
            if (plan.intermediate() != null) {
                schedule(meeting.classId, meetingId, null, person, "intermediate", plan.intermediate(),
                        "email.meeting.intermediate", args(meeting, person));
            }
            if (plan.fin() != null) {
                schedule(meeting.classId, meetingId, null, person, "final", plan.fin(),
                        "email.meeting.final", args(meeting, person));
            }
        }
    }

    @Override
    @Transactional
    public void meetingCancelled(long meetingId) {
        cancelPending(meetingId);
        var meeting = meeting(meetingId);
        for (Person person : participants(meetingId)) {
            deliver(meeting.classId, meetingId, null, person, "cancelled", clock.now(),
                    "email.meeting.cancelled", args(meeting, person));
        }
    }

    @Override
    @Transactional
    public void meetingMoved(long oldMeetingId, long newMeetingId) {
        cancelPending(oldMeetingId);
        meetingAnnounced(newMeetingId);
    }

    @Override
    @Transactional
    public void participantAdded(long meetingId, long studentId) {
        var meeting = meeting(meetingId);
        var person = person(studentId);
        deliver(meeting.classId, meetingId, null, person, "participant_added", clock.now(),
                "email.meeting.participant_added", args(meeting, person));
    }

    @Override
    @Transactional
    public void participantRemoved(long meetingId, long studentId) {
        var meeting = meeting(meetingId);
        var person = person(studentId);
        deliver(meeting.classId, meetingId, null, person, "participant_removed", clock.now(),
                "email.meeting.participant_removed", args(meeting, person));
    }

    @Override
    @Transactional
    public void voteOpened(long voteId) {
        var vote = vote(voteId);
        for (Person person : eligible(voteId)) {
            deliver(vote.classId, null, voteId, person, "vote_opened", clock.now(),
                    "email.vote.opened", new Object[]{vote.question, texts.when(vote.deadline, person.language, vote.zone)});
        }
    }

    @Override
    public void studentDeparted(long classId, long studentId, List<Long> chiefIds) {
        var zone = gate.load(classId).zone();
        var name = jdbc.sql("SELECT full_name FROM students WHERE id = :id").param("id", studentId).query(String.class).single();
        for (Long chiefId : chiefIds) {
            deliver(classId, null, null, person(chiefId), "student_departed", clock.now(),
                    "email.alert.departed", new Object[]{name});
        }
    }

    @Override
    public void groupChangeRequested(long requestId) {
        var row = jdbc.sql("""
                        SELECT r.student_id, r.to_group_id, g.chief_id, g.class_id, s.full_name, g.name
                        FROM group_change_requests r
                        JOIN project_group g ON g.id = r.to_group_id
                        JOIN students s ON s.id = r.student_id
                        WHERE r.id = :id
                        """)
                .param("id", requestId)
                .query((rs, n) -> new Object[]{rs.getLong(1), rs.getLong(2), rs.getLong(3), rs.getLong(4), rs.getString(5), rs.getString(6)})
                .single();
        deliver((Long) row[3], null, null, person((Long) row[2]), "group_change", clock.now(),
                "email.alert.group_change", new Object[]{row[4], row[5]});
    }

    @Override
    public void chiefUnreachable(long groupId) {
        var row = jdbc.sql("""
                        SELECT g.class_id, g.name FROM project_group g WHERE g.id = :id
                        """)
                .param("id", groupId)
                .query((rs, n) -> new Object[]{rs.getLong(1), rs.getString(2)})
                .single();
        for (Long adminId : admins((Long) row[0])) {
            deliver((Long) row[0], null, null, person(adminId), "chief_unreachable", clock.now(),
                    "email.alert.chief_unreachable", new Object[]{row[1]});
        }
    }

    @Override
    public void memberRemoved(long groupId, long studentId) {
        var row = jdbc.sql("SELECT class_id, name FROM project_group WHERE id = :id")
                .param("id", groupId)
                .query((rs, n) -> new Object[]{rs.getLong(1), rs.getString(2)})
                .single();
        deliver((Long) row[0], null, null, person(studentId), "member_removed", clock.now(),
                "email.alert.member_removed", new Object[]{row[1]});
    }

    public void reviseDue(long classId, long studentId, long subjectId, String day, String title, String body) {
        Person person = person(studentId);
        String type = "revise_due:" + subjectId + ":" + day;
        Instant when = clock.now();
        insert(classId, null, null, person, type, "application", when, title, body, "sent");
        insert(classId, null, null, person, type, "email", when, title, body, "pending");
        if (hasPush(person.id)) {
            insert(classId, null, null, person, type, "push", when, title, body, "pending");
        }
    }

    public void tick() {
        transactions.executeWithoutResult(status -> planScans());
        List<Long> ids = transactions.execute(status -> claim());
        if (ids == null) {
            return;
        }
        for (Long id : ids) {
            transactions.executeWithoutResult(status -> sendOne(id));
        }
    }

    public void alertSaturation(long classId, long chiefId, long studentId, String studentName, double ratio) {
        deliver(classId, null, null, person(chiefId), "saturation:" + clock.now().toEpochMilli(), clock.now(),
                "email.alert.saturation", new Object[]{studentName, ratio});
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> inbox(StudentPrincipal actor) {
        return jdbc.sql("""
                        SELECT id, title, body, notification_type, send_at, read_at
                        FROM notification
                        WHERE student_id = :id AND channel = 'application' AND status = 'sent'
                          AND (:admin OR notification_type IS DISTINCT FROM 'email_failed')
                        ORDER BY send_at DESC
                        LIMIT 100
                        """)
                .param("id", actor.id())
                .param("admin", gate.isAdmin(actor.classId(), actor.id()))
                .query((rs, n) -> Map.<String, Object>of(
                        "id", rs.getLong("id"),
                        "title", rs.getString("title"),
                        "body", rs.getString("body"),
                        "type", rs.getString("notification_type"),
                        "sentAt", rs.getTimestamp("send_at").toInstant().toString(),
                        "read", rs.getTimestamp("read_at") != null))
                .list();
    }

    public int unread(StudentPrincipal actor) {
        int bounce = jdbc.sql("""
                        SELECT CASE WHEN EXISTS (
                          SELECT 1 FROM notification
                          WHERE student_id = :id AND channel = 'application' AND status = 'sent' AND read_at IS NULL
                            AND notification_type = 'email_failed'
                        ) THEN 1 ELSE 0 END
                        """)
                .param("id", actor.id()).query(Integer.class).single();
        int other = jdbc.sql("""
                        SELECT count(*) FROM notification
                        WHERE student_id = :id AND channel = 'application' AND status = 'sent' AND read_at IS NULL
                          AND notification_type IS DISTINCT FROM 'email_failed'
                        """)
                .param("id", actor.id()).query(Integer.class).single();
        if (!gate.isAdmin(actor.classId(), actor.id())) return other;
        return bounce + other;
    }

    @Transactional
    public void markRead(StudentPrincipal actor, long id) {
        jdbc.sql("""
                        UPDATE notification SET read_at = :now
                        WHERE id = :id AND student_id = :student AND channel = 'application' AND read_at IS NULL
                        """)
                .param("now", Timestamp.from(clock.now()))
                .param("id", id)
                .param("student", actor.id())
                .update();
    }

    @Transactional
    public int markAllRead(StudentPrincipal actor) {
        int total = 0;
        while (true) {
            int n = jdbc.sql("""
                            WITH batch AS (
                              SELECT id FROM notification
                              WHERE student_id = :student AND channel = 'application' AND status = 'sent' AND read_at IS NULL
                              ORDER BY id
                              LIMIT 400
                            )
                            UPDATE notification n SET read_at = :now
                            FROM batch WHERE n.id = batch.id
                            """)
                    .param("now", Timestamp.from(clock.now()))
                    .param("student", actor.id())
                    .update();
            total += n;
            if (n == 0) break;
        }
        return total;
    }

    public Map<String, Object> pushConfig() {
        return Map.of(
                "publicKey", push.publicKey() == null ? "" : push.publicKey(),
                "iosRequiresInstalledPwa", true);
    }

    @Transactional
    public void subscribe(StudentPrincipal actor, String endpoint, String p256dh, String authKey, String device) {
        jdbc.sql("""
                        INSERT INTO push_subscription (student_id, endpoint, p256dh, auth_key, device)
                        VALUES (:s, :e, :p, :a, :d)
                        ON CONFLICT (endpoint) DO UPDATE
                          SET student_id = :s, p256dh = :p, auth_key = :a, device = :d
                        """)
                .param("s", actor.id()).param("e", endpoint).param("p", p256dh).param("a", authKey).param("d", device)
                .update();
    }

    @Transactional
    public void unsubscribe(StudentPrincipal actor, String endpoint) {
        jdbc.sql("DELETE FROM push_subscription WHERE student_id = :s AND endpoint = :e")
                .param("s", actor.id()).param("e", endpoint).update();
    }

    @Transactional
    public void emailStatus(String providerId, String status) {
        var row = jdbc.sql("""
                        SELECT id, student_id, meeting_id, vote_id
                        FROM notification WHERE provider_message_id = :id
                        """)
                .param("id", providerId)
                .query((rs, n) -> new long[]{rs.getLong(1), rs.getLong(2), rs.getLong(3), rs.getLong(4)})
                .optional()
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        long classId = classOfStudent(row[1]);
        registry.append(RegistryEvent.EMAIL_DELIVERY_STATUS, null, classId, List.of(row[1]),
                Map.of("notificationId", row[0], "status", status));
    }

    private void planScans() {
        var due = jdbc.sql("""
                        SELECT m.id, m.ends_at, g.class_id, COALESCE(g.attendance_taker_id, g.chief_id) AS who
                        FROM meeting m JOIN project_group g ON g.id = m.group_id
                        WHERE m.status = 'announced' AND m.ends_at <= :now
                        """)
                .param("now", Timestamp.from(clock.now()))
                .query((rs, n) -> new Object[]{rs.getLong(1), rs.getTimestamp(2).toInstant(), rs.getLong(3), rs.getLong(4)})
                .list();
        for (Object[] row : due) {
            schedule((Long) row[2], (Long) row[0], null, person((Long) row[3]),
                    "attendance_due", (Instant) row[1], "email.attendance.due", new Object[]{row[0]});
            schedule((Long) row[2], (Long) row[0], null, person((Long) row[3]),
                    "attendance_reminder", ((Instant) row[1]).plus(Duration.ofHours(23)),
                    "email.attendance.reminder", new Object[]{row[0]});
        }
        var missing = jdbc.sql("""
                        SELECT m.id, g.class_id, m.ends_at
                        FROM meeting m JOIN project_group g ON g.id = m.group_id
                        WHERE m.status = 'announced'
                          AND m.ends_at + interval '24 hours' <= :now
                          AND NOT EXISTS (SELECT 1 FROM attendance a WHERE a.meeting_id = m.id)
                        """)
                .param("now", Timestamp.from(clock.now()))
                .query((rs, n) -> new Object[]{rs.getLong(1), rs.getLong(2), rs.getTimestamp(3).toInstant()})
                .list();
        for (Object[] row : missing) {
            for (Long adminId : admins((Long) row[1])) {
                schedule((Long) row[1], (Long) row[0], null, person(adminId), "attendance_missing",
                        ((Instant) row[2]).plus(Duration.ofHours(24)), "email.attendance.missing", new Object[]{row[0]});
            }
        }
        var votes = jdbc.sql("""
                        SELECT id, class_id, starts_at, deadline FROM vote WHERE status = 'open'
                        """)
                .param("now", Timestamp.from(clock.now()))
                .query((rs, n) -> new Object[]{
                        rs.getLong(1), rs.getLong(2), rs.getTimestamp(3).toInstant(), rs.getTimestamp(4).toInstant()})
                .list();
        for (Object[] row : votes) {
            Instant start = (Instant) row[2];
            Instant deadline = (Instant) row[3];
            Instant mid = start.plus(Duration.between(start, deadline).dividedBy(2));
            if (!clock.now().isBefore(mid)) {
                for (Person person : eligible((Long) row[0])) {
                    if (!hasBallot((Long) row[0], person.id)) {
                        schedule((Long) row[1], null, (Long) row[0], person, "vote_mid", mid,
                                "email.vote.reminder", new Object[]{row[0]});
                    }
                }
            }
        }
    }

    private List<Long> claim() {
        return jdbc.sql("""
                        UPDATE notification SET status = 'sending', attempt_count = attempt_count + 1
                        WHERE id IN (
                          SELECT id FROM notification
                          WHERE status = 'pending' AND send_at <= :now
                          ORDER BY id
                          FOR UPDATE SKIP LOCKED
                          LIMIT 50
                        )
                        RETURNING id
                        """)
                .param("now", Timestamp.from(clock.now()))
                .query(Long.class)
                .list();
    }

    private void sendOne(long id) {
        var row = jdbc.sql("""
                        SELECT n.id, n.student_id, n.channel, n.notification_type, n.title, n.body, n.attempt_count,
                               n.meeting_id, n.vote_id, s.email::text AS email, s.preferred_language
                        FROM notification n JOIN students s ON s.id = n.student_id
                        WHERE n.id = :id
                        """)
                .param("id", id)
                .query((rs, n) -> new Pending(
                        rs.getLong("id"),
                        rs.getLong("student_id"),
                        rs.getString("channel"),
                        rs.getString("notification_type"),
                        rs.getString("title"),
                        rs.getString("body"),
                        rs.getInt("attempt_count"),
                        (Long) rs.getObject("meeting_id"),
                        (Long) rs.getObject("vote_id"),
                        rs.getString("email")))
                .single();
        if ("sms".equals(row.channel)) {
            fail(row, "sms_forbidden", true);
            return;
        }
        if ("vote_mid".equals(row.type) || "vote_final".equals(row.type)) {
            if (row.voteId != null && hasBallot(row.voteId, row.studentId)) {
                jdbc.sql("UPDATE notification SET status = 'cancelled' WHERE id = :id").param("id", row.id).update();
                return;
            }
        }
        if ("attendance_missing".equals(row.type) && row.meetingId != null && attendanceExists(row.meetingId)) {
            jdbc.sql("UPDATE notification SET status = 'cancelled' WHERE id = :id").param("id", row.id).update();
            return;
        }
        try {
            if ("email".equals(row.channel)) {
                email.send(row.email, row.title, row.body);
            } else if ("push".equals(row.channel)) {
                sendPush(row);
            }
            jdbc.sql("UPDATE notification SET status = 'sent', sent_at = :now WHERE id = :id")
                    .param("now", Timestamp.from(clock.now())).param("id", row.id).update();
            long classId = classOfStudent(row.studentId);
            RegistryEvent event = "push".equals(row.channel) ? RegistryEvent.PUSH_SENT : RegistryEvent.NOTIFICATION_SENT;
            registry.append(event, null, classId, List.of(row.studentId),
                    Map.of("notificationId", row.id, "channel", row.channel, "type", row.type));
        } catch (ExpiredSubscription exception) {
            jdbc.sql("DELETE FROM push_subscription WHERE endpoint = :e").param("e", exception.endpoint).update();
            jdbc.sql("UPDATE notification SET status = 'failed', last_error = 'push_expired' WHERE id = :id")
                    .param("id", row.id).update();
            registry.append(RegistryEvent.PUSH_EXPIRED, null, classOfStudent(row.studentId), List.of(row.studentId),
                    Map.of("notificationId", row.id));
        } catch (RuntimeException exception) {
            log.warn("notification {} failed", row.id);
            fail(row, "send_failed", false);
        }
    }

    private void sendPush(Pending row) {
        var subscriptions = jdbc.sql("""
                        SELECT endpoint, p256dh, auth_key FROM push_subscription WHERE student_id = :id
                        """)
                .param("id", row.studentId)
                .query((rs, n) -> new String[]{rs.getString(1), rs.getString(2), rs.getString(3)})
                .list();
        if (subscriptions.isEmpty()) {
            throw new RuntimeException("no_subscription");
        }
        for (String[] subscription : subscriptions) {
            push.send(subscription[0], subscription[1], subscription[2], row.title);
        }
    }

    private void fail(Pending row, String error, boolean terminal) {
        boolean again = !terminal && row.attempt < 4;
        if (again) {
            Duration wait = BACKOFF[Math.min(row.attempt - 1, BACKOFF.length - 1)];
            jdbc.sql("""
                            UPDATE notification
                            SET status = 'pending', send_at = :when, last_error = :error
                            WHERE id = :id
                            """)
                    .param("when", Timestamp.from(clock.now().plus(wait)))
                    .param("error", error)
                    .param("id", row.id)
                    .update();
            registry.append(RegistryEvent.NOTIFICATION_RETRIED, null, classOfStudent(row.studentId), List.of(row.studentId),
                    Map.of("notificationId", row.id, "attempt", row.attempt, "channel", row.channel));
        } else {
            jdbc.sql("UPDATE notification SET status = 'failed', last_error = :error WHERE id = :id")
                    .param("error", error).param("id", row.id).update();
            registry.append(RegistryEvent.NOTIFICATION_FAILED, null, classOfStudent(row.studentId), List.of(row.studentId),
                    Map.of("notificationId", row.id, "channel", row.channel));
            if ("email".equals(row.channel) && row.meetingId != null && !"email_failed".equals(row.type)) {
                long organizer = jdbc.sql("SELECT organizer_id FROM meeting WHERE id = :id")
                        .param("id", row.meetingId).query(Long.class).single();
                alertEmailFailed(organizer, row.meetingId, row.email);
            }
        }
    }

    private void deliver(long classId, Long meetingId, Long voteId, Person person, String type, Instant when, String key, Object[] args) {
        String title = texts.text(key + ".subject", person.language, args);
        String body = texts.text(key + ".body", person.language, args);
        insert(classId, meetingId, voteId, person, type, "application", when, title, body, "sent");
        insert(classId, meetingId, voteId, person, type, "email", when, title, body, when.isAfter(clock.now()) ? "pending" : "pending");
        if (hasPush(person.id)) {
            insert(classId, meetingId, voteId, person, type, "push", when, title, body, "pending");
        }
        registry.append(RegistryEvent.NOTIFICATION_SENT, null, classId, List.of(person.id),
                Map.of("channel", "application", "type", type));
    }

    private void schedule(long classId, Long meetingId, Long voteId, Person person, String type, Instant when, String key, Object[] args) {
        String title = texts.text(key + ".subject", person.language, args);
        String body = texts.text(key + ".body", person.language, args);
        for (String channel : hasPush(person.id) ? List.of("application", "email", "push") : List.of("application", "email")) {
            insert(classId, meetingId, voteId, person, type, channel, when, title, body, "pending");
        }
    }

    private void alertEmailFailed(long organizerId, long meetingId, String email) {
        if (email == null || !email.contains("@")) return;
        Person organizer = person(organizerId);
        long classId = classOfStudent(organizerId);
        String address = email;
        String title = texts.text("email.alert.email_failed.subject", organizer.language);
        String body = texts.text("email.alert.email_failed.body", organizer.language, address);
        String dedupe = "bounce:" + organizerId + ":application";
        jdbc.sql("""
                        INSERT INTO notification (
                          meeting_id, vote_id, student_id, notification_type, channel, send_at, sent_at, status, title, body, dedupe_key)
                        VALUES (:m, null, :s, 'email_failed', 'application', :sendAt, :sentAt, 'sent', :title, :body, :dedupe)
                        ON CONFLICT (dedupe_key) DO NOTHING
                        """)
                .param("m", meetingId)
                .param("s", organizerId)
                .param("sendAt", Timestamp.from(clock.now()))
                .param("sentAt", Timestamp.from(clock.now()))
                .param("title", title)
                .param("body", body)
                .param("dedupe", dedupe)
                .update();
        registry.append(RegistryEvent.NOTIFICATION_SENT, null, classId, List.of(organizerId),
                Map.of("channel", "application", "type", "email_failed"));
    }

    private void insert(long classId, Long meetingId, Long voteId, Person person, String type, String channel,
                        Instant when, String title, String body, String status) {
        String dedupe = "c:" + classId + ":m:" + meetingId + ":v:" + voteId + ":s:" + person.id + ":t:" + type + ":ch:" + channel;
        jdbc.sql("""
                        INSERT INTO notification (
                          meeting_id, vote_id, student_id, notification_type, channel, send_at, sent_at, status, title, body, dedupe_key)
                        VALUES (:m, :v, :s, :type, :channel, :sendAt, :sentAt, :status, :title, :body, :dedupe)
                        ON CONFLICT (dedupe_key) DO NOTHING
                        """)
                .param("m", meetingId)
                .param("v", voteId)
                .param("s", person.id)
                .param("type", type)
                .param("channel", channel)
                .param("sendAt", Timestamp.from(when))
                .param("sentAt", "sent".equals(status) ? Timestamp.from(clock.now()) : null)
                .param("status", status)
                .param("title", title)
                .param("body", body)
                .param("dedupe", dedupe)
                .update();
    }

    private void cancelPending(long meetingId) {
        jdbc.sql("""
                        UPDATE notification SET status = 'cancelled'
                        WHERE meeting_id = :id AND status = 'pending'
                          AND notification_type IN ('intermediate', 'final', 'attendance_due', 'attendance_reminder', 'attendance_missing')
                        """)
                .param("id", meetingId).update();
    }

    private boolean hasBallot(long voteId, long studentId) {
        return jdbc.sql("SELECT 1 FROM vote_ballot WHERE vote_id = :v AND student_id = :s")
                .param("v", voteId).param("s", studentId).query(Integer.class).optional().isPresent();
    }

    private boolean attendanceExists(long meetingId) {
        return jdbc.sql("SELECT 1 FROM attendance WHERE meeting_id = :id")
                .param("id", meetingId).query(Integer.class).optional().isPresent();
    }

    private boolean hasPush(long studentId) {
        return jdbc.sql("SELECT 1 FROM push_subscription WHERE student_id = :id")
                .param("id", studentId).query(Integer.class).optional().isPresent();
    }

    private long classOfStudent(long studentId) {
        return jdbc.sql("SELECT class_id FROM students WHERE id = :id").param("id", studentId).query(Long.class).single();
    }

    private List<Long> admins(long classId) {
        return jdbc.sql("SELECT student_id FROM admin_grants WHERE class_id = :id AND revoked_at IS NULL")
                .param("id", classId).query(Long.class).list();
    }

    private Person person(long studentId) {
        return jdbc.sql("SELECT id, email::text, preferred_language FROM students WHERE id = :id")
                .param("id", studentId)
                .query((rs, n) -> new Person(rs.getLong(1), rs.getString(2), rs.getString(3)))
                .single();
    }

    private List<Person> participants(long meetingId) {
        return jdbc.sql("""
                        SELECT s.id, s.email::text, s.preferred_language
                        FROM meeting_participants mp JOIN students s ON s.id = mp.student_id
                        WHERE mp.meeting_id = :id AND mp.removed_at IS NULL
                        """)
                .param("id", meetingId)
                .query((rs, n) -> new Person(rs.getLong(1), rs.getString(2), rs.getString(3)))
                .list();
    }

    private List<Person> eligible(long voteId) {
        return jdbc.sql("""
                        SELECT s.id, s.email::text, s.preferred_language
                        FROM vote_eligible e JOIN students s ON s.id = e.student_id
                        WHERE e.vote_id = :id
                        """)
                .param("id", voteId)
                .query((rs, n) -> new Person(rs.getLong(1), rs.getString(2), rs.getString(3)))
                .list();
    }

    private MeetingInfo meeting(long meetingId) {
        return jdbc.sql("""
                        SELECT m.id, g.class_id, m.starts_at, m.ends_at, m.title, m.urgent,
                               m.intermediate_reminder, m.final_reminder, g.name,
                               c.announcement_delay_blocks, c.final_reminder_minutes, c.timezone
                        FROM meeting m
                        JOIN project_group g ON g.id = m.group_id
                        JOIN classrooms c ON c.id = g.class_id
                        WHERE m.id = :id
                        """)
                .param("id", meetingId)
                .query((rs, n) -> new MeetingInfo(
                        rs.getLong(1), rs.getLong(2), rs.getTimestamp(3).toInstant(), rs.getTimestamp(4).toInstant(),
                        rs.getString(5), rs.getBoolean(6), rs.getBoolean(7), rs.getBoolean(8), rs.getString(9),
                        rs.getInt(10), rs.getInt(11), java.time.ZoneId.of(rs.getString(12))))
                .single();
    }

    private VoteInfo vote(long voteId) {
        return jdbc.sql("""
                        SELECT v.id, v.class_id, v.question, v.deadline, c.timezone
                        FROM vote v JOIN classrooms c ON c.id = v.class_id WHERE v.id = :id
                        """)
                .param("id", voteId)
                .query((rs, n) -> new VoteInfo(rs.getLong(1), rs.getLong(2), rs.getString(3),
                        rs.getTimestamp(4).toInstant(), java.time.ZoneId.of(rs.getString(5))))
                .single();
    }

    private Object[] args(MeetingInfo meeting, Person person) {
        return new Object[]{meeting.groupName, meeting.title, texts.when(meeting.startsAt, person.language, meeting.zone)};
    }

    private record Person(long id, String email, String language) {
    }

    private record MeetingInfo(long id, long classId, Instant startsAt, Instant endsAt, String title, boolean urgent,
                               boolean intermediate, boolean fin, String groupName, int delayBlocks, int reminderMinutes,
                               java.time.ZoneId zone) {
    }

    private record VoteInfo(long id, long classId, String question, Instant deadline, java.time.ZoneId zone) {
    }

    private record Pending(long id, long studentId, String channel, String type, String title, String body, int attempt,
                           Long meetingId, Long voteId, String email) {
    }

    public static final class ExpiredSubscription extends RuntimeException {
        final String endpoint;

        public ExpiredSubscription(String endpoint) {
            this.endpoint = endpoint;
        }
    }
}
