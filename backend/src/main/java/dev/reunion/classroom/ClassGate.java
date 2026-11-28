package dev.reunion.classroom;

import dev.reunion.clock.AppClock;
import dev.reunion.error.ApiException;
import dev.reunion.error.ErrorCode;
import dev.reunion.security.StudentPrincipal;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.ZoneId;

@Component
public class ClassGate {
    private final JdbcClient jdbc;
    private final AppClock clock;

    public ClassGate(JdbcClient jdbc, AppClock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    public record ClassInfo(
            long id,
            String name,
            long ownerId,
            int delayBlocks,
            int reminderMinutes,
            int emergencyQuota,
            double saturationThreshold,
            int retentionMonths,
            String status,
            Instant archivedAt,
            Instant accessRemovedAt,
            ZoneId zone
    ) {
        public boolean archived() {
            return "archived".equals(status);
        }
    }

    public ClassInfo load(long classId) {
        return jdbc.sql("""
                        SELECT id, name, owner_id, announcement_delay_blocks, final_reminder_minutes,
                               emergency_weekly_quota, saturation_alert_threshold, access_retention_months,
                               status, archived_at, access_removed_at, timezone
                        FROM classrooms WHERE id = :id
                        """)
                .param("id", classId)
                .query((rs, n) -> new ClassInfo(
                        rs.getLong("id"),
                        rs.getString("name"),
                        rs.getLong("owner_id"),
                        rs.getInt("announcement_delay_blocks"),
                        rs.getInt("final_reminder_minutes"),
                        rs.getInt("emergency_weekly_quota"),
                        rs.getDouble("saturation_alert_threshold"),
                        rs.getInt("access_retention_months"),
                        rs.getString("status"),
                        instant(rs.getTimestamp("archived_at")),
                        instant(rs.getTimestamp("access_removed_at")),
                        ZoneId.of(rs.getString("timezone"))))
                .optional()
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
    }

    public void assertWritable(ClassInfo info) {
        if (info.archived()) {
            throw new ApiException(ErrorCode.ARCHIVED);
        }
    }

    public void assertReadable(ClassInfo info) {
        if (info.accessRemovedAt() != null && !info.accessRemovedAt().isAfter(clock.now())) {
            throw new ApiException(ErrorCode.ACCESS_EXPIRED);
        }
    }

    public boolean isAdmin(long classId, long studentId) {
        return jdbc.sql("""
                        SELECT 1 FROM admin_grants
                        WHERE class_id = :classId AND student_id = :studentId AND revoked_at IS NULL
                        """)
                .param("classId", classId)
                .param("studentId", studentId)
                .query(Integer.class)
                .optional()
                .isPresent();
    }

    public void requireAdmin(StudentPrincipal actor) {
        if (!isAdmin(actor.classId(), actor.id())) {
            throw new ApiException(ErrorCode.DROITS);
        }
        assertWritable(load(actor.classId()));
    }

    public void requireOwner(StudentPrincipal actor) {
        if (load(actor.classId()).ownerId() != actor.id()) {
            throw new ApiException(ErrorCode.DROITS);
        }
    }

    private static Instant instant(Timestamp timestamp) {
        return timestamp == null ? null : timestamp.toInstant();
    }
}
