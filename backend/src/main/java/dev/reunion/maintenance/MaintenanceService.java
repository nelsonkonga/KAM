package dev.reunion.maintenance;

import dev.reunion.clock.AppClock;
import dev.reunion.registry.Registry;
import dev.reunion.registry.RegistryEvent;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;

@Service
public class MaintenanceService {
    private final JdbcClient jdbc;
    private final Registry registry;
    private final AppClock clock;

    public MaintenanceService(JdbcClient jdbc, Registry registry, AppClock clock) {
        this.jdbc = jdbc;
        this.registry = registry;
        this.clock = clock;
    }

    @Transactional
    public void run() {
        expireAccess();
        succeedOwner();
    }

    private void expireAccess() {
        var rows = jdbc.sql("""
                        SELECT id, owner_id, archived_at, access_retention_months
                        FROM classrooms
                        WHERE status = 'archived' AND access_removed_at IS NULL
                        """)
                .query((rs, n) -> new Object[]{
                        rs.getLong(1), rs.getLong(2), rs.getTimestamp(3).toInstant(), rs.getInt(4)})
                .list();
        for (Object[] row : rows) {
            Instant due = ((Instant) row[2]).atZone(ZoneOffset.UTC).plusMonths((Integer) row[3]).toInstant();
            if (!clock.now().isBefore(due)) {
                jdbc.sql("UPDATE classrooms SET access_removed_at = :now WHERE id = :id")
                        .param("now", Timestamp.from(clock.now()))
                        .param("id", (Long) row[0])
                        .update();
                registry.append(RegistryEvent.ACCESS_EXPIRED, null, (Long) row[0], List.of((Long) row[1]),
                        Map.of("months", row[3]));
            }
        }
    }

    private void succeedOwner() {
        var rows = jdbc.sql("""
                        SELECT c.id, c.owner_id, COALESCE(s.last_active_at, s.created_at) AS seen
                        FROM classrooms c JOIN students s ON s.id = c.owner_id
                        WHERE c.status = 'active'
                        """)
                .query((rs, n) -> new Object[]{rs.getLong(1), rs.getLong(2), rs.getTimestamp(3).toInstant()})
                .list();
        for (Object[] row : rows) {
            if (((Instant) row[2]).plus(java.time.Duration.ofDays(60)).isAfter(clock.now())) {
                continue;
            }
            var heir = jdbc.sql("""
                            SELECT student_id FROM admin_grants
                            WHERE class_id = :classId AND nominated_by = :owner AND revoked_at IS NULL
                            ORDER BY nominated_at, id
                            LIMIT 1
                            """)
                    .param("classId", (Long) row[0])
                    .param("owner", (Long) row[1])
                    .query(Long.class)
                    .optional();
            if (heir.isEmpty()) {
                continue;
            }
            jdbc.sql("UPDATE classrooms SET owner_id = :heir WHERE id = :id")
                    .param("heir", heir.get()).param("id", (Long) row[0]).update();
            registry.append(RegistryEvent.OWNERSHIP_SUCCESSION, null, (Long) row[0], List.of((Long) row[1], heir.get()),
                    Map.of("from", row[1], "to", heir.get()));
        }
    }
}
