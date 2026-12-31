package dev.reunion.revise;

import dev.reunion.clock.AppClock;
import dev.reunion.notification.NotificationService;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Date;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;

@Service
public class ReviseReminderService {
    private final JdbcClient jdbc;
    private final AppClock clock;
    private final NotificationService notifications;

    public ReviseReminderService(JdbcClient jdbc, AppClock clock, NotificationService notifications) {
        this.jdbc = jdbc;
        this.clock = clock;
        this.notifications = notifications;
    }

    @Transactional
    public int enqueueDue() {
        Instant now = clock.now();
        var rows = jdbc.sql("""
                        SELECT rs.student_id, rs.subject_id, rs.remind_hour, rs.remind_minute, rs.quiet_start, rs.quiet_end,
                               rs.timezone, rs.last_reminded_on, rs.daily_goal, s.class_id, s.title,
                               st.preferred_language
                        FROM revise_settings rs
                        JOIN subjects s ON s.id = rs.subject_id
                        JOIN students st ON st.id = rs.student_id
                        WHERE rs.remind AND s.status = 'published'
                        """)
                .query((rs, n) -> new Row(
                        rs.getLong("student_id"),
                        rs.getLong("subject_id"),
                        rs.getInt("remind_hour"),
                        rs.getInt("remind_minute"),
                        rs.getObject("quiet_start") == null ? null : rs.getInt("quiet_start"),
                        rs.getObject("quiet_end") == null ? null : rs.getInt("quiet_end"),
                        rs.getString("timezone"),
                        rs.getDate("last_reminded_on") == null ? null : rs.getDate("last_reminded_on").toLocalDate(),
                        rs.getInt("daily_goal"),
                        rs.getLong("class_id"),
                        rs.getString("title"),
                        rs.getString("preferred_language")))
                .list();
        int sent = 0;
        for (Row row : rows) {
            ZoneId zone;
            try {
                zone = ZoneId.of(row.timezone);
            } catch (Exception exception) {
                zone = ZoneId.of("Europe/Paris");
            }
            ZonedDateTime local = now.atZone(zone);
            if (row.lastReminded != null && row.lastReminded.equals(local.toLocalDate())) continue;
            if (local.getHour() != row.hour || local.getMinute() != row.minute) continue;
            if (quiet(local.getHour(), row.quietStart, row.quietEnd)) continue;
            int due = jdbc.sql("""
                            SELECT COUNT(*) FROM card_state
                            WHERE student_id = :st AND subject_id = :su AND (due_at IS NULL OR due_at <= :now)
                            """)
                    .param("st", row.studentId).param("su", row.subjectId).param("now", Timestamp.from(now))
                    .query(Integer.class).single();
            int today = jdbc.sql("""
                            SELECT COUNT(*) FROM review_events
                            WHERE student_id = :st AND subject_id = :su AND client_at >= :start AND client_at < :end
                            """)
                    .param("st", row.studentId).param("su", row.subjectId)
                    .param("start", Timestamp.from(local.toLocalDate().atStartOfDay(zone).toInstant()))
                    .param("end", Timestamp.from(local.toLocalDate().plusDays(1).atStartOfDay(zone).toInstant()))
                    .query(Integer.class).single();
            if (due == 0 && today >= row.goal) continue;
            int n = Math.max(due, Math.max(0, row.goal - today));
            notifications.reviseDue(row.classId, row.studentId, row.subjectId, local.toLocalDate().toString(),
                    title(row.language, row.title), body(row.language, row.title, n));
            jdbc.sql("UPDATE revise_settings SET last_reminded_on = :d WHERE student_id = :st AND subject_id = :su")
                    .param("d", Date.valueOf(local.toLocalDate()))
                    .param("st", row.studentId)
                    .param("su", row.subjectId)
                    .update();
            sent += 1;
        }
        return sent;
    }

    private static boolean quiet(int hour, Integer start, Integer end) {
        if (start == null || end == null) return false;
        if (start.equals(end)) return false;
        if (start < end) return hour >= start && hour < end;
        return hour >= start || hour < end;
    }

    private static String title(String language, String subject) {
        return "en".equals(language) ? "Reviews: " + subject : "Révisions: " + subject;
    }

    private static String body(String language, String subject, int n) {
        return "en".equals(language)
                ? "You have " + n + (n == 1 ? " due card" : " due cards") + " for " + subject + "."
                : "Tu as " + n + (n > 1 ? " cartes à revoir" : " carte à revoir") + " pour " + subject + ".";
    }

    private record Row(
            long studentId,
            long subjectId,
            int hour,
            int minute,
            Integer quietStart,
            Integer quietEnd,
            String timezone,
            LocalDate lastReminded,
            int goal,
            long classId,
            String title,
            String language) {
    }
}
