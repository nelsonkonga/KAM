package dev.reunion.registry;

import dev.reunion.classroom.ClassGate;
import dev.reunion.clock.AppClock;
import dev.reunion.error.ApiException;
import dev.reunion.error.ErrorCode;
import dev.reunion.security.CurrentUser;
import dev.reunion.security.StudentPrincipal;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
public class RegistryController {
    private final JdbcClient jdbc;
    private final CurrentUser current;
    private final ClassGate gate;
    private final Registry registry;
    private final AppClock clock;

    public RegistryController(JdbcClient jdbc, CurrentUser current, ClassGate gate, Registry registry, AppClock clock) {
        this.jdbc = jdbc;
        this.current = current;
        this.gate = gate;
        this.registry = registry;
        this.clock = clock;
    }

    public record ReopenRequest(String reason) {
    }

    @GetMapping("/api/registry")
    public Object mine(@RequestParam(required = false) Long studentId) {
        var actor = current.require();
        var info = gate.load(actor.classId());
        if (info.accessRemovedAt() != null && !info.accessRemovedAt().isAfter(clock.now())) {
            throw new ApiException(ErrorCode.ACCESS_EXPIRED);
        }
        long subject = actor.id();
        if (studentId != null) {
            if (!gate.isAdmin(actor.classId(), actor.id())) {
                throw new ApiException(ErrorCode.DROITS);
            }
            subject = studentId;
        }
        return jdbc.sql("""
                        SELECT id, occurred_at, event_type, actor_id
                        FROM registry_entries
                        WHERE (payload->>'classId')::bigint = :classId
                          AND (
                            actor_id = :me
                            OR payload->'studentIds' @> jsonb_build_array(:me)
                          )
                        ORDER BY id DESC
                        LIMIT 200
                        """)
                .param("classId", actor.classId())
                .param("me", subject)
                .query((rs, n) -> Map.of(
                        "id", rs.getLong("id"),
                        "occurredAt", rs.getTimestamp("occurred_at").toInstant().toString(),
                        "eventType", rs.getString("event_type"),
                        "actorId", rs.getObject("actor_id") == null ? 0 : rs.getLong("actor_id")))
                .list();
    }

    @GetMapping("/api/registry/{id}")
    public Map<String, Object> one(@PathVariable long id) {
        var actor = current.require();
        var info = gate.load(actor.classId());
        var row = load(id, actor.classId());
        boolean expired = info.accessRemovedAt() != null && !info.accessRemovedAt().isAfter(clock.now());
        boolean concerned = concerned(row, actor.id());
        boolean admin = gate.isAdmin(actor.classId(), actor.id());
        if (expired) {
            if (!reopened(id) || !(actor.id() == info.ownerId() || concerned)) {
                throw new ApiException(ErrorCode.ACCESS_EXPIRED);
            }
        } else if (!concerned && !admin) {
            throw new ApiException(ErrorCode.DROITS);
        }
        return row;
    }

    @PostMapping("/api/registry/{id}/reopen")
    @Transactional
    public Map<String, String> reopen(@PathVariable long id, @RequestBody ReopenRequest request) {
        var actor = current.require();
        var info = gate.load(actor.classId());
        if (actor.id() != info.ownerId()) {
            throw new ApiException(ErrorCode.DROITS);
        }
        if (request.reason() == null || request.reason().isBlank()) {
            throw new ApiException(ErrorCode.FORME);
        }
        load(id, actor.classId());
        registry.append(RegistryEvent.ACCESS_REOPENED, actor.id(), actor.classId(), java.util.List.of(actor.id()),
                Map.of("entryId", id, "reason", request.reason()));
        return Map.of("status", "ok");
    }

    private Map<String, Object> load(long id, long classId) {
        return jdbc.sql("""
                        SELECT id, occurred_at, event_type, actor_id, payload::text AS payload
                        FROM registry_entries
                        WHERE id = :id AND (payload->>'classId')::bigint = :classId
                        """)
                .param("id", id)
                .param("classId", classId)
                .query((rs, n) -> Map.<String, Object>of(
                        "id", rs.getLong("id"),
                        "occurredAt", rs.getTimestamp("occurred_at").toInstant().toString(),
                        "eventType", rs.getString("event_type"),
                        "actorId", rs.getObject("actor_id") == null ? 0 : rs.getLong("actor_id"),
                        "payload", rs.getString("payload")))
                .optional()
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
    }

    private boolean concerned(Map<String, Object> row, long studentId) {
        if (((Number) row.get("actorId")).longValue() == studentId) {
            return true;
        }
        String payload = String.valueOf(row.get("payload"));
        return payload.contains("\"studentIds\"") && payload.contains(Long.toString(studentId));
    }

    private boolean reopened(long entryId) {
        return jdbc.sql("""
                        SELECT 1 FROM registry_entries
                        WHERE event_type = 'access_reopened'
                          AND (payload->>'entryId')::bigint = :id
                        """)
                .param("id", entryId)
                .query(Integer.class)
                .optional()
                .isPresent();
    }
}
