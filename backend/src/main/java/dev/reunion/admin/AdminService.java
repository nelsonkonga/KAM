package dev.reunion.admin;

import dev.reunion.classroom.ClassGate;
import dev.reunion.clock.AppClock;
import dev.reunion.error.ApiException;
import dev.reunion.error.ErrorCode;
import dev.reunion.registry.Registry;
import dev.reunion.registry.RegistryEvent;
import dev.reunion.security.StudentPrincipal;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.util.List;
import java.util.Map;

@Service
public class AdminService {
    private final JdbcClient jdbc;
    private final ClassGate gate;
    private final Registry registry;
    private final AppClock clock;

    public AdminService(JdbcClient jdbc, ClassGate gate, Registry registry, AppClock clock) {
        this.jdbc = jdbc;
        this.gate = gate;
        this.registry = registry;
        this.clock = clock;
    }

    public List<Map<String, Object>> list(StudentPrincipal actor) {
        if (!gate.isAdmin(actor.classId(), actor.id())) {
            throw new ApiException(ErrorCode.DROITS);
        }
        gate.assertReadable(gate.load(actor.classId()));
        return jdbc.sql("""
                        SELECT g.student_id, s.full_name, g.nominated_by, g.nominated_at
                        FROM admin_grants g JOIN students s ON s.id = g.student_id
                        WHERE g.class_id = :id AND g.revoked_at IS NULL
                        ORDER BY g.nominated_at, g.id
                        """)
                .param("id", actor.classId())
                .query((rs, n) -> Map.<String, Object>of(
                        "studentId", rs.getLong("student_id"),
                        "fullName", rs.getString("full_name"),
                        "nominatedBy", rs.getObject("nominated_by") == null ? 0 : rs.getLong("nominated_by"),
                        "nominatedAt", rs.getTimestamp("nominated_at").toInstant().toString()))
                .list();
    }

    @Transactional
    public void grant(StudentPrincipal actor, long studentId) {
        gate.requireAdmin(actor);
        if (studentId == actor.id()) {
            throw new ApiException(ErrorCode.FORME);
        }
        boolean student = jdbc.sql("SELECT 1 FROM students WHERE id = :id AND class_id = :classId AND active")
                .param("id", studentId).param("classId", actor.classId())
                .query(Integer.class).optional().isPresent();
        if (!student || gate.isAdmin(actor.classId(), studentId)) {
            throw new ApiException(ErrorCode.FORME);
        }
        jdbc.sql("""
                        INSERT INTO admin_grants (class_id, student_id, nominated_by, nominated_at)
                        VALUES (:classId, :student, :by, :now)
                        """)
                .param("classId", actor.classId())
                .param("student", studentId)
                .param("by", actor.id())
                .param("now", Timestamp.from(clock.now()))
                .update();
        registry.append(RegistryEvent.ADMIN_GRANTED, actor.id(), actor.classId(), List.of(actor.id(), studentId),
                Map.of("studentId", studentId, "nominatedBy", actor.id()));
    }

    @Transactional
    public void revoke(StudentPrincipal actor, long studentId) {
        gate.requireAdmin(actor);
        var info = gate.load(actor.classId());
        if (studentId == info.ownerId()) {
            throw new ApiException(ErrorCode.DROITS);
        }
        if (!canRevoke(actor.classId(), actor.id(), studentId)) {
            throw new ApiException(ErrorCode.DROITS);
        }
        int updated = jdbc.sql("""
                        UPDATE admin_grants
                        SET revoked_at = :now, revoked_by = :by
                        WHERE class_id = :classId AND student_id = :student AND revoked_at IS NULL
                        """)
                .param("now", Timestamp.from(clock.now()))
                .param("by", actor.id())
                .param("classId", actor.classId())
                .param("student", studentId)
                .update();
        if (updated == 0) {
            throw new ApiException(ErrorCode.NOT_FOUND);
        }
        registry.append(RegistryEvent.ADMIN_REVOKED, actor.id(), actor.classId(), List.of(actor.id(), studentId),
                Map.of("studentId", studentId));
    }

    @Transactional
    public void transfer(StudentPrincipal actor, long studentId) {
        gate.requireOwner(actor);
        gate.assertWritable(gate.load(actor.classId()));
        if (!gate.isAdmin(actor.classId(), studentId) || studentId == actor.id()) {
            throw new ApiException(ErrorCode.FORME);
        }
        jdbc.sql("UPDATE classrooms SET owner_id = :student WHERE id = :id")
                .param("student", studentId).param("id", actor.classId()).update();
        registry.append(RegistryEvent.OWNERSHIP_TRANSFERRED, actor.id(), actor.classId(), List.of(actor.id(), studentId),
                Map.of("from", actor.id(), "to", studentId));
    }

    private boolean canRevoke(long classId, long actorId, long targetId) {
        Long current = jdbc.sql("""
                        SELECT nominated_by FROM admin_grants
                        WHERE class_id = :classId AND student_id = :student AND revoked_at IS NULL
                        """)
                .param("classId", classId).param("student", targetId)
                .query(Long.class).optional().orElse(null);
        int guard = 0;
        while (current != null && guard++ < 1000) {
            if (current == actorId) {
                return true;
            }
            current = jdbc.sql("""
                            SELECT nominated_by FROM admin_grants
                            WHERE class_id = :classId AND student_id = :student AND revoked_at IS NULL
                            """)
                    .param("classId", classId).param("student", current)
                    .query((rs, n) -> (Long) rs.getObject(1))
                    .optional().orElse(null);
        }
        return false;
    }
}
