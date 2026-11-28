package dev.reunion.viability;

import dev.reunion.classroom.ClassGate;
import dev.reunion.clock.AppClock;
import dev.reunion.error.ApiException;
import dev.reunion.error.ErrorCode;
import dev.reunion.notification.NotificationService;
import dev.reunion.security.StudentPrincipal;
import dev.reunion.time.TimeRules;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.json.JsonMapper;

import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class ViabilityService implements StructuralChangeListener {
    private final JdbcClient jdbc;
    private final ClassGate gate;
    private final AppClock clock;
    private final NotificationService notifications;
    private final JsonMapper json;
    private final RestClient http;
    private final String key;
    private final int debounceSeconds;
    private final ConcurrentHashMap<Long, Instant> due = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<Long, Boolean> lastOk = new ConcurrentHashMap<>();

    public ViabilityService(
            JdbcClient jdbc,
            ClassGate gate,
            AppClock clock,
            NotificationService notifications,
            JsonMapper json,
            @Value("${app.viability.url}") String url,
            @Value("${app.viability.key:}") String key,
            @Value("${app.viability.debounce-seconds:3}") int debounceSeconds) {
        this.jdbc = jdbc;
        this.gate = gate;
        this.clock = clock;
        this.notifications = notifications;
        this.json = json;
        this.key = key;
        this.debounceSeconds = debounceSeconds;
        this.http = RestClient.builder().baseUrl(url).build();
    }

    @Override
    public void onStructuralChange(long classId) {
        due.put(classId, clock.now().plusSeconds(debounceSeconds));
    }

    public void flush() {
        Instant now = clock.now();
        for (var entry : List.copyOf(due.entrySet())) {
            if (!entry.getValue().isAfter(now)) {
                due.remove(entry.getKey());
                compute(entry.getKey());
            }
        }
    }

    public Map<String, Object> dashboard(StudentPrincipal actor) {
        if (!gate.isAdmin(actor.classId(), actor.id())) {
            throw new ApiException(ErrorCode.DROITS);
        }
        gate.assertReadable(gate.load(actor.classId()));
        if (!Boolean.TRUE.equals(lastOk.get(actor.classId()))) {
            return Map.of("available", false, "code", "CALCULATION_UNAVAILABLE");
        }
        var snapshot = jdbc.sql("""
                        SELECT result::text, exact, computed_at FROM viability_snapshot
                        WHERE class_id = :id ORDER BY computed_at DESC LIMIT 1
                        """)
                .param("id", actor.classId())
                .query((rs, n) -> Map.<String, Object>of(
                        "available", true,
                        "exact", rs.getBoolean("exact"),
                        "computedAt", rs.getTimestamp("computed_at").toInstant().toString(),
                        "result", rs.getString("result")))
                .optional()
                .orElse(Map.of("available", false, "code", "CALCULATION_UNAVAILABLE"));
        return snapshot;
    }

    @SuppressWarnings("unchecked")
    public void compute(long classId) {
        try {
            var info = gate.load(classId);
            int t = freeBlocks(classId);
            var students = jdbc.sql("SELECT id FROM students WHERE class_id = :id AND active")
                    .param("id", classId).query(Long.class).list();
            var groups = jdbc.sql("""
                            SELECT id, typical_duration_blocks FROM project_group
                            WHERE class_id = :id AND status = 'validated'
                            """)
                    .param("id", classId)
                    .query((rs, n) -> new long[]{rs.getLong(1), rs.getInt(2)})
                    .list();
            var request = new LinkedHashMap<String, Object>();
            request.put("T", t);
            var studentPayload = new ArrayList<Map<String, Object>>();
            for (Long studentId : students) {
                studentPayload.add(Map.of("id", studentId, "booked", booked(studentId, info)));
            }
            request.put("students", studentPayload);
            var groupPayload = new ArrayList<Map<String, Object>>();
            for (long[] group : groups) {
                var members = jdbc.sql("""
                                SELECT student_id FROM group_members WHERE group_id = :id AND left_at IS NULL
                                """).param("id", group[0]).query(Long.class).list();
                groupPayload.add(Map.of("id", group[0], "d", group[1], "members", members));
            }
            request.put("groups", groupPayload);
            String response = http.post()
                    .uri("/viability")
                    .header("X-Viability-Key", key)
                    .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(String.class);
            var tree = json.readTree(response);
            jdbc.sql("""
                            INSERT INTO viability_snapshot (class_id, computed_at, result, exact)
                            VALUES (:id, :now, CAST(:result AS jsonb), :exact)
                            """)
                    .param("id", classId)
                    .param("now", Timestamp.from(clock.now()))
                    .param("result", response)
                    .param("exact", tree.path("exact").asBoolean())
                    .update();
            lastOk.put(classId, true);
            alert(classId, info.saturationThreshold(), tree);
        } catch (RuntimeException exception) {
            lastOk.put(classId, false);
        }
    }

    @SuppressWarnings("unchecked")
    private void alert(long classId, double threshold, tools.jackson.databind.JsonNode tree) {
        var saturation = tree.path("saturation");
        if (!saturation.isArray()) {
            return;
        }
        for (var node : saturation) {
            long studentId = node.path("studentId").asLong();
            double ratio = node.path("ratio").asDouble();
            boolean armed = jdbc.sql("""
                            SELECT armed FROM saturation_alert_state WHERE class_id = :c AND student_id = :s
                            """)
                    .param("c", classId).param("s", studentId)
                    .query(Boolean.class).optional().orElse(true);
            if (ratio >= threshold && armed) {
                String name = jdbc.sql("SELECT full_name FROM students WHERE id = :id")
                        .param("id", studentId).query(String.class).single();
                var chiefs = jdbc.sql("""
                                SELECT DISTINCT g.chief_id
                                FROM group_members m JOIN project_group g ON g.id = m.group_id
                                WHERE m.student_id = :s AND m.left_at IS NULL AND g.status = 'validated'
                                """)
                        .param("s", studentId).query(Long.class).list();
                for (Long chiefId : chiefs) {
                    notifications.alertSaturation(classId, chiefId, studentId, name, ratio);
                }
                jdbc.sql("""
                                INSERT INTO saturation_alert_state (class_id, student_id, armed)
                                VALUES (:c, :s, false)
                                ON CONFLICT (class_id, student_id) DO UPDATE SET armed = false
                                """)
                        .param("c", classId).param("s", studentId).update();
            } else if (ratio < threshold) {
                jdbc.sql("""
                                INSERT INTO saturation_alert_state (class_id, student_id, armed)
                                VALUES (:c, :s, true)
                                ON CONFLICT (class_id, student_id) DO UPDATE SET armed = true
                                """)
                        .param("c", classId).param("s", studentId).update();
            }
        }
    }

    private int freeBlocks(long classId) {
        var courses = jdbc.sql("""
                        SELECT day_of_week, start_block, end_block FROM timetable_block WHERE class_id = :id
                        """)
                .param("id", classId)
                .query((rs, n) -> new TimeRules.CourseBlock(rs.getInt(1), rs.getInt(2), rs.getInt(3)))
                .list();
        return TimeRules.freeBlocksInWeek(courses);
    }

    private int booked(long studentId, ClassGate.ClassInfo info) {
        var start = dev.reunion.time.TimeRules.weekStart(clock.now(), info.zone());
        var end = start.plusDays(7);
        Number minutes = jdbc.sql("""
                        SELECT COALESCE(SUM(EXTRACT(EPOCH FROM (LEAST(m.ends_at, :end) - GREATEST(m.starts_at, :start))) / 60), 0)
                        FROM meeting_participants mp
                        JOIN meeting m ON m.id = mp.meeting_id
                        WHERE mp.student_id = :s AND mp.active AND m.status = 'announced'
                          AND m.starts_at < :end AND m.ends_at > :start
                        """)
                .param("s", studentId)
                .param("start", Timestamp.from(start.toInstant()))
                .param("end", Timestamp.from(end.toInstant()))
                .query(Number.class)
                .single();
        return minutes == null ? 0 : minutes.intValue() / 15;
    }
}
