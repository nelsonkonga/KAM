package dev.reunion.revise;

import dev.reunion.classroom.ClassGate;
import dev.reunion.clock.AppClock;
import dev.reunion.error.ApiException;
import dev.reunion.error.ErrorCode;
import dev.reunion.registry.Registry;
import dev.reunion.registry.RegistryEvent;
import dev.reunion.security.StudentPrincipal;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
public class ReviseService {
    private static final Logger log = LoggerFactory.getLogger(ReviseService.class);
    private final JdbcClient jdbc;
    private final ClassGate gate;
    private final Registry registry;
    private final AppClock clock;
    private final JsonMapper json;
    private final ReviseRateLimiter limiter;

    public ReviseService(
            JdbcClient jdbc,
            ClassGate gate,
            Registry registry,
            AppClock clock,
            JsonMapper json,
            ReviseRateLimiter limiter) {
        this.jdbc = jdbc;
        this.gate = gate;
        this.registry = registry;
        this.clock = clock;
        this.json = json;
        this.limiter = limiter;
    }

    @Transactional
    public void ensureBuiltin(StudentPrincipal actor) {
        readable(actor);
        byte[] raw;
        try (InputStream in = ReviseService.class.getResourceAsStream("/packs/admin-reseau.kam.json")) {
            if (in == null) return;
            raw = in.readAllBytes();
        } catch (IOException exception) {
            log.warn("builtin pack unreadable", exception);
            return;
        }
        var loaded = PackArchive.read(raw, "admin-reseau.kam.json", json);
        var report = PackValidator.validate(loaded.pack(), PackArchive.names(loaded.media()), null);
        if (!report.ok()) {
            log.warn("builtin pack rejected {}", report.asMap().get("issues"));
            return;
        }
        Integer existing = jdbc.sql("SELECT count(*) FROM subjects WHERE class_id = :c AND status <> 'archived'")
                .param("c", actor.classId()).query(Integer.class).single();
        long ownerId = gate.load(actor.classId()).ownerId();
        if (existing != null && existing > 0) {
            refreshBuiltin(actor.classId(), ownerId, loaded);
            return;
        }
        try {
            insertPublished(actor.classId(), ownerId, loaded);
        } catch (DataIntegrityViolationException ignored) {
            // another request created the subject
        }
    }

    public List<Map<String, Object>> list(StudentPrincipal actor) {
        readable(actor);
        return jdbc.sql("""
                        SELECT s.id, s.slug, s.title, s.status, s.updated_at, s.class_daily_goal,
                               v.version_number, v.fingerprint
                        FROM subjects s
                        LEFT JOIN subject_versions v ON v.id = s.published_version_id
                        WHERE s.class_id = :c AND s.status <> 'archived'
                        ORDER BY s.title
                        """)
                .param("c", actor.classId())
                .query((rs, n) -> map(
                        "id", rs.getLong("id"),
                        "slug", rs.getString("slug"),
                        "title", rs.getString("title"),
                        "status", rs.getString("status"),
                        "updatedAt", rs.getTimestamp("updated_at").toInstant().toString(),
                        "version", rs.getObject("version_number"),
                        "fingerprint", rs.getString("fingerprint"),
                        "classDailyGoal", rs.getInt("class_daily_goal"),
                        "manager", canManage(actor, rs.getLong("id"))))
                .list();
    }

    public Map<String, Object> published(StudentPrincipal actor, long subjectId) {
        readable(actor);
        var row = subject(actor.classId(), subjectId);
        if (row.publishedVersionId == null) throw new ApiException(ErrorCode.NOT_FOUND);
        JsonNode pack = packOf(row.publishedVersionId);
        return Map.of(
                "id", row.id,
                "slug", row.slug,
                "title", row.title,
                "status", row.status,
                "classDailyGoal", row.classDailyGoal,
                "pack", json.convertValue(pack, Map.class),
                "versionId", row.publishedVersionId);
    }

    @Transactional
    public Map<String, Object> importPack(StudentPrincipal actor, MultipartFile file) {
        writable(actor);
        limiter.check("import:" + actor.id(), 8, Duration.ofMinutes(15));
        byte[] raw;
        try {
            raw = file.getBytes();
        } catch (Exception exception) {
            throw new ApiException(ErrorCode.VALIDATION);
        }
        var loaded = PackArchive.read(raw, file.getOriginalFilename(), json);
        var previous = Optional.<JsonNode>empty();
        String slug = loaded.pack().path("matiere").path("id").asString("");
        Long existingId = jdbc.sql("SELECT id FROM subjects WHERE class_id = :c AND slug = :s")
                .param("c", actor.classId()).param("s", slug).query(Long.class).optional().orElse(null);
        if (existingId != null) {
            requireManager(actor, existingId);
            Long pub = jdbc.sql("SELECT published_version_id FROM subjects WHERE id = :id")
                    .param("id", existingId).query(Long.class).optional().orElse(null);
            if (pub != null) previous = Optional.of(packOf(pub));
        } else if (!gate.isAdmin(actor.classId(), actor.id())) {
            throw new ApiException(ErrorCode.DROITS);
        }
        var report = PackValidator.validate(loaded.pack(), PackArchive.names(loaded.media()), previous.orElse(null));
        if (!report.ok()) {
            throw new ApiException(ErrorCode.VALIDATION, Map.of("report", report.asMap()));
        }
        long subjectId;
        if (existingId == null) {
            subjectId = jdbc.sql("""
                            INSERT INTO subjects (class_id, slug, title, status)
                            VALUES (:c, :slug, :title, 'draft') RETURNING id
                            """)
                    .param("c", actor.classId())
                    .param("slug", slug)
                    .param("title", loaded.pack().path("matiere").path("titre").asString())
                    .query(Long.class).single();
        } else {
            subjectId = existingId;
            jdbc.sql("UPDATE subjects SET title = :t, updated_at = :now WHERE id = :id")
                    .param("t", loaded.pack().path("matiere").path("titre").asString())
                    .param("now", Timestamp.from(clock.now()))
                    .param("id", subjectId)
                    .update();
        }
        int next = jdbc.sql("SELECT COALESCE(MAX(version_number), 0) + 1 FROM subject_versions WHERE subject_id = :id")
                .param("id", subjectId).query(Integer.class).single();
        String fingerprint = sha256(json.writeValueAsString(loaded.pack()));
        long versionId = jdbc.sql("""
                        INSERT INTO subject_versions (subject_id, version_number, pack, fingerprint, author_id, notes, published)
                        VALUES (:s, :n, CAST(:pack AS jsonb), :fp, :a, '', false) RETURNING id
                        """)
                .param("s", subjectId)
                .param("n", next)
                .param("pack", json.writeValueAsString(loaded.pack()))
                .param("fp", fingerprint)
                .param("a", actor.id())
                .query(Long.class).single();
        for (var media : loaded.media().values()) {
            jdbc.sql("""
                            INSERT INTO subject_media (subject_id, version_id, filename, mime_type, bytes, byte_size)
                            VALUES (:s, :v, :f, :m, :b, :sz)
                            """)
                    .param("s", subjectId)
                    .param("v", versionId)
                    .param("f", media.filename())
                    .param("m", media.mime())
                    .param("b", media.bytes())
                    .param("sz", media.bytes().length)
                    .update();
        }
        registry.append(RegistryEvent.SUBJECT_IMPORTED, actor.id(), actor.classId(), List.of(actor.id()),
                Map.of("subjectId", subjectId, "versionId", versionId, "slug", slug));
        var body = new LinkedHashMap<String, Object>();
        body.put("subjectId", subjectId);
        body.put("versionId", versionId);
        body.put("versionNumber", next);
        body.put("report", report.asMap());
        body.put("pack", json.convertValue(loaded.pack(), Map.class));
        return body;
    }

    @Transactional
    public Map<String, Object> publish(StudentPrincipal actor, long subjectId, String notes) {
        writable(actor);
        requireManager(actor, subjectId);
        Long draft = jdbc.sql("""
                        SELECT id FROM subject_versions WHERE subject_id = :s ORDER BY version_number DESC LIMIT 1
                        """)
                .param("s", subjectId).query(Long.class).optional().orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        jdbc.sql("UPDATE subject_versions SET published = true, notes = :n WHERE id = :id")
                .param("n", notes == null ? "" : notes).param("id", draft).update();
        jdbc.sql("UPDATE subjects SET published_version_id = :v, status = 'published', updated_at = :now WHERE id = :id")
                .param("v", draft).param("now", Timestamp.from(clock.now())).param("id", subjectId).update();
        registry.append(RegistryEvent.SUBJECT_PUBLISHED, actor.id(), actor.classId(), List.of(actor.id()),
                Map.of("subjectId", subjectId, "versionId", draft));
        return Map.of("status", "ok", "versionId", draft);
    }

    @Transactional
    public Map<String, Object> restore(StudentPrincipal actor, long subjectId, long versionId) {
        writable(actor);
        requireManager(actor, subjectId);
        Integer found = jdbc.sql("SELECT 1 FROM subject_versions WHERE id = :v AND subject_id = :s")
                .param("v", versionId).param("s", subjectId).query(Integer.class).optional().orElse(null);
        if (found == null) throw new ApiException(ErrorCode.NOT_FOUND);
        jdbc.sql("UPDATE subjects SET published_version_id = :v, status = 'published', updated_at = :now WHERE id = :id")
                .param("v", versionId).param("now", Timestamp.from(clock.now())).param("id", subjectId).update();
        registry.append(RegistryEvent.SUBJECT_RESTORED, actor.id(), actor.classId(), List.of(actor.id()),
                Map.of("subjectId", subjectId, "versionId", versionId));
        return Map.of("status", "ok");
    }

    @Transactional
    public Map<String, String> archive(StudentPrincipal actor, long subjectId) {
        writable(actor);
        if (!gate.isAdmin(actor.classId(), actor.id())) throw new ApiException(ErrorCode.DROITS);
        subject(actor.classId(), subjectId);
        jdbc.sql("UPDATE subjects SET status = 'archived', updated_at = :now WHERE id = :id")
                .param("now", Timestamp.from(clock.now())).param("id", subjectId).update();
        registry.append(RegistryEvent.SUBJECT_DELETED, actor.id(), actor.classId(), List.of(actor.id()),
                Map.of("subjectId", subjectId));
        return Map.of("status", "ok");
    }

    public List<Map<String, Object>> versions(StudentPrincipal actor, long subjectId) {
        readable(actor);
        requireManager(actor, subjectId);
        return jdbc.sql("""
                        SELECT id, version_number, fingerprint, notes, published, created_at, author_id
                        FROM subject_versions WHERE subject_id = :s ORDER BY version_number DESC
                        """)
                .param("s", subjectId)
                .query((rs, n) -> map(
                        "id", rs.getLong("id"),
                        "versionNumber", rs.getInt("version_number"),
                        "fingerprint", rs.getString("fingerprint"),
                        "notes", rs.getString("notes"),
                        "published", rs.getBoolean("published"),
                        "createdAt", rs.getTimestamp("created_at").toInstant().toString(),
                        "authorId", rs.getLong("author_id")))
                .list();
    }

    public byte[] exportZip(StudentPrincipal actor, long subjectId) {
        readable(actor);
        var row = subject(actor.classId(), subjectId);
        if (row.publishedVersionId == null) throw new ApiException(ErrorCode.NOT_FOUND);
        JsonNode pack = packOf(row.publishedVersionId);
        Map<String, PackArchive.Media> media = new LinkedHashMap<>();
        jdbc.sql("SELECT filename, mime_type, bytes FROM subject_media WHERE version_id = :v")
                .param("v", row.publishedVersionId)
                .query((rs, n) -> {
                    media.put(rs.getString(1), new PackArchive.Media(rs.getString(1), rs.getString(2), rs.getBytes(3)));
                    return 1;
                })
                .list();
        return PackArchive.writeZip(pack, media, json);
    }

    public MediaFile media(StudentPrincipal actor, long subjectId, String filename) {
        readable(actor);
        var row = subject(actor.classId(), subjectId);
        if (row.publishedVersionId == null) throw new ApiException(ErrorCode.NOT_FOUND);
        return jdbc.sql("""
                        SELECT mime_type, bytes FROM subject_media
                        WHERE version_id = :v AND filename = :f
                        """)
                .param("v", row.publishedVersionId)
                .param("f", filename)
                .query((rs, n) -> new MediaFile(rs.getString(1), rs.getBytes(2)))
                .optional()
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
    }

    @Transactional
    public Map<String, Object> sync(StudentPrincipal actor, Map<String, Object> body) {
        readable(actor);
        limiter.check("sync:" + actor.id(), 60, Duration.ofMinutes(1));
        long subjectId = asLong(body.get("subjectId"));
        subject(actor.classId(), subjectId);
        long cursor = body.get("cursor") instanceof Number n ? n.longValue() : 0L;
        var info = gate.load(actor.classId());
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> events = body.get("events") instanceof List<?> list
                ? list.stream().map(item -> item instanceof Map<?, ?> map ? cast(map) : Map.<String, Object>of()).toList()
                : List.of();
        if (!info.archived()) {
            for (var event : events) {
                insertEvent(actor, subjectId, event);
            }
        } else if (!events.isEmpty()) {
            throw new ApiException(ErrorCode.ARCHIVED);
        }
        List<Map<String, Object>> out = jdbc.sql("""
                        SELECT id, subject_id, item_id, client_event_id::text, client_at, result, confidence, duration_ms, mode, payload
                        FROM review_events
                        WHERE student_id = :s AND subject_id = :sub AND id > :c
                        ORDER BY id
                        """)
                .param("s", actor.id())
                .param("sub", subjectId)
                .param("c", cursor)
                .query((rs, n) -> map(
                        "id", rs.getLong("id"),
                        "subject_id", rs.getLong("subject_id"),
                        "item_id", rs.getString("item_id"),
                        "client_event_id", rs.getString("client_event_id"),
                        "client_at", rs.getTimestamp("client_at").toInstant().toString(),
                        "result", rs.getString("result"),
                        "confidence", rs.getString("confidence"),
                        "duration_ms", rs.getObject("duration_ms"),
                        "mode", rs.getString("mode"),
                        "payload", json.readTree(rs.getString("payload"))))
                .list();
        long newCursor = out.stream().mapToLong(row -> ((Number) row.get("id")).longValue()).max().orElse(cursor);
        return Map.of("events", out, "cursor", newCursor);
    }

    private void insertEvent(StudentPrincipal actor, long subjectId, Map<String, Object> event) {
        UUID clientId;
        try {
            clientId = UUID.fromString(String.valueOf(event.get("client_event_id")));
        } catch (Exception exception) {
            throw new ApiException(ErrorCode.VALIDATION, Map.of("detail", "client_event_id"));
        }
        Instant clientAt = Instant.parse(String.valueOf(event.getOrDefault("client_at", clock.now().toString())));
        String result = String.valueOf(event.getOrDefault("result", "skipped"));
        Long inserted = jdbc.sql("""
                        INSERT INTO review_events (
                          student_id, subject_id, item_id, client_event_id, client_at, result, confidence, duration_ms, mode, payload)
                        VALUES (:st, :su, :item, :cid, :at, :res, :conf, :dur, :mode, CAST(:payload AS jsonb))
                        ON CONFLICT (student_id, client_event_id) DO NOTHING
                        RETURNING id
                        """)
                .param("st", actor.id())
                .param("su", subjectId)
                .param("item", String.valueOf(event.get("item_id")))
                .param("cid", clientId)
                .param("at", Timestamp.from(clientAt))
                .param("res", result)
                .param("conf", event.get("confidence") == null ? null : String.valueOf(event.get("confidence")))
                .param("dur", event.get("duration_ms") instanceof Number n ? n.intValue() : null)
                .param("mode", String.valueOf(event.getOrDefault("mode", "practice")))
                .param("payload", json.writeValueAsString(event.getOrDefault("payload", Map.of())))
                .query(Long.class)
                .optional()
                .orElse(null);
        if (inserted != null && !"skipped".equals(result)) {
            updateCard(actor.id(), subjectId, String.valueOf(event.get("item_id")), result, clientAt);
        }
    }

    private void updateCard(long studentId, long subjectId, String itemId, String result, Instant at) {
        Fsrs.Card previous = jdbc.sql("""
                        SELECT difficulty, stability, reps, lapses, due_at, updated_at
                        FROM card_state WHERE student_id = :st AND subject_id = :su AND item_id = :item
                        """)
                .param("st", studentId).param("su", subjectId).param("item", itemId)
                .query((rs, n) -> new Fsrs.Card(
                        rs.getDouble("difficulty"),
                        rs.getDouble("stability"),
                        rs.getInt("reps"),
                        rs.getInt("lapses"),
                        rs.getTimestamp("due_at") == null ? null : rs.getTimestamp("due_at").toInstant(),
                        rs.getTimestamp("updated_at") == null ? null : rs.getTimestamp("updated_at").toInstant()))
                .optional()
                .orElse(null);
        double retention = jdbc.sql("SELECT retention FROM revise_settings WHERE student_id = :st AND subject_id = :su")
                .param("st", studentId).param("su", subjectId)
                .query(Double.class).optional().orElse(0.9);
        Fsrs.Card next = Fsrs.review(previous, Fsrs.gradeOf(result), at, retention);
        jdbc.sql("""
                        INSERT INTO card_state (student_id, subject_id, item_id, due_at, stability, difficulty, reps, lapses, last_result, updated_at)
                        VALUES (:st, :su, :item, :due, :s, :d, :r, :l, :res, :now)
                        ON CONFLICT (student_id, subject_id, item_id) DO UPDATE SET
                          due_at = EXCLUDED.due_at,
                          stability = EXCLUDED.stability,
                          difficulty = EXCLUDED.difficulty,
                          reps = EXCLUDED.reps,
                          lapses = EXCLUDED.lapses,
                          last_result = EXCLUDED.last_result,
                          updated_at = EXCLUDED.updated_at
                        """)
                .param("st", studentId)
                .param("su", subjectId)
                .param("item", itemId)
                .param("due", Timestamp.from(next.due()))
                .param("s", next.stability())
                .param("d", next.difficulty())
                .param("r", next.reps())
                .param("l", next.lapses())
                .param("res", result)
                .param("now", Timestamp.from(at))
                .update();
    }

    @Transactional
    public Map<String, Object> saveExam(StudentPrincipal actor, Map<String, Object> body) {
        writable(actor);
        long subjectId = asLong(body.get("subjectId"));
        subject(actor.classId(), subjectId);
        long id = jdbc.sql("""
                        INSERT INTO exam_attempts (student_id, subject_id, format_id, started_at, finished_at, duration_seconds, score, max_score, grade_on_20, item_ids, answers, official_replay)
                        VALUES (:st, :su, :fmt, :start, :end, :dur, :score, :max, :g, CAST(:items AS jsonb), CAST(:ans AS jsonb), :off)
                        RETURNING id
                        """)
                .param("st", actor.id())
                .param("su", subjectId)
                .param("fmt", String.valueOf(body.getOrDefault("formatId", "sn")))
                .param("start", Timestamp.from(Instant.parse(String.valueOf(body.getOrDefault("startedAt", clock.now().toString())))))
                .param("end", Timestamp.from(clock.now()))
                .param("dur", body.get("durationSeconds") instanceof Number n ? n.intValue() : 0)
                .param("score", body.get("score"))
                .param("max", body.get("maxScore"))
                .param("g", body.get("gradeOn20"))
                .param("items", json.writeValueAsString(body.getOrDefault("itemIds", List.of())))
                .param("ans", json.writeValueAsString(body.getOrDefault("answers", Map.of())))
                .param("off", Boolean.TRUE.equals(body.get("officialReplay")))
                .query(Long.class).single();
        return Map.of("id", id);
    }

    public List<Map<String, Object>> exams(StudentPrincipal actor, long subjectId) {
        readable(actor);
        return jdbc.sql("""
                        SELECT id, format_id, started_at, finished_at, grade_on_20, score, max_score
                        FROM exam_attempts WHERE student_id = :s AND subject_id = :sub ORDER BY id DESC
                        """)
                .param("s", actor.id()).param("sub", subjectId)
                .query((rs, n) -> map(
                        "id", rs.getLong("id"),
                        "formatId", rs.getString("format_id"),
                        "startedAt", rs.getTimestamp("started_at").toInstant().toString(),
                        "finishedAt", rs.getTimestamp("finished_at") == null ? "" : rs.getTimestamp("finished_at").toInstant().toString(),
                        "gradeOn20", rs.getBigDecimal("grade_on_20"),
                        "score", rs.getBigDecimal("score"),
                        "maxScore", rs.getBigDecimal("max_score")))
                .list();
    }

    public Map<String, Object> settings(StudentPrincipal actor, long subjectId) {
        readable(actor);
        return jdbc.sql("SELECT * FROM revise_settings WHERE student_id = :s AND subject_id = :sub")
                .param("s", actor.id()).param("sub", subjectId)
                .query((rs, n) -> map(
                        "examAt", rs.getDate("exam_at") == null ? "" : rs.getDate("exam_at").toString(),
                        "examLabel", rs.getString("exam_label"),
                        "scoreCorrect", rs.getBigDecimal("score_correct"),
                        "scoreWrong", rs.getBigDecimal("score_wrong"),
                        "scoreBlank", rs.getBigDecimal("score_blank"),
                        "dailyGoal", rs.getInt("daily_goal"),
                        "remind", rs.getBoolean("remind"),
                        "remindHour", rs.getInt("remind_hour"),
                        "remindMinute", rs.getInt("remind_minute"),
                        "timezone", rs.getString("timezone"),
                        "retention", rs.getBigDecimal("retention"),
                        "newPerDay", rs.getInt("new_per_day"),
                        "reviewLimit", rs.getInt("review_limit")))
                .optional()
                .orElse(Map.of());
    }

    @Transactional
    public Map<String, Object> saveSettings(StudentPrincipal actor, long subjectId, Map<String, Object> body) {
        writable(actor);
        subject(actor.classId(), subjectId);
        jdbc.sql("""
                        INSERT INTO revise_settings (student_id, subject_id, exam_at, exam_label, score_correct, score_wrong, score_blank, daily_goal, remind, remind_hour, remind_minute, timezone)
                        VALUES (:st, :su, CAST(:exam AS date), :label, :sc, :sw, :sb, :goal, :rem, :hour, :min, :tz)
                        ON CONFLICT (student_id, subject_id) DO UPDATE SET
                          exam_at = EXCLUDED.exam_at,
                          exam_label = EXCLUDED.exam_label,
                          score_correct = EXCLUDED.score_correct,
                          score_wrong = EXCLUDED.score_wrong,
                          score_blank = EXCLUDED.score_blank,
                          daily_goal = EXCLUDED.daily_goal,
                          remind = EXCLUDED.remind,
                          remind_hour = EXCLUDED.remind_hour,
                          remind_minute = EXCLUDED.remind_minute,
                          timezone = EXCLUDED.timezone,
                          updated_at = now()
                        """)
                .param("st", actor.id())
                .param("su", subjectId)
                .param("exam", emptyToNull(body.get("examAt")))
                .param("label", String.valueOf(body.getOrDefault("examLabel", "")))
                .param("sc", body.getOrDefault("scoreCorrect", 0.5))
                .param("sw", body.getOrDefault("scoreWrong", -1))
                .param("sb", body.getOrDefault("scoreBlank", 0))
                .param("goal", body.getOrDefault("dailyGoal", 20))
                .param("rem", Boolean.TRUE.equals(body.get("remind")))
                .param("hour", body.get("remindHour") instanceof Number n ? n.intValue() : 19)
                .param("min", body.get("remindMinute") instanceof Number n ? Math.min(59, Math.max(0, n.intValue())) : 0)
                .param("tz", String.valueOf(body.getOrDefault("timezone", "Europe/Paris")))
                .update();
        if (body.get("classDailyGoal") instanceof Number goal && canManage(actor, subjectId)) {
            jdbc.sql("UPDATE subjects SET class_daily_goal = :g, updated_at = :now WHERE id = :id")
                    .param("g", goal.intValue())
                    .param("now", Timestamp.from(clock.now()))
                    .param("id", subjectId)
                    .update();
        }
        return settings(actor, subjectId);
    }

    @Transactional
    public Map<String, String> resetProgress(StudentPrincipal actor, long subjectId) {
        writable(actor);
        jdbc.sql("DELETE FROM review_events WHERE student_id = :s AND subject_id = :sub")
                .param("s", actor.id()).param("sub", subjectId).update();
        jdbc.sql("DELETE FROM card_state WHERE student_id = :s AND subject_id = :sub")
                .param("s", actor.id()).param("sub", subjectId).update();
        jdbc.sql("DELETE FROM exam_attempts WHERE student_id = :s AND subject_id = :sub")
                .param("s", actor.id()).param("sub", subjectId).update();
        return Map.of("status", "ok");
    }

    @Transactional
    public Map<String, Object> report(StudentPrincipal actor, Map<String, Object> body) {
        writable(actor);
        long subjectId = asLong(body.get("subjectId"));
        subject(actor.classId(), subjectId);
        String message = String.valueOf(body.getOrDefault("message", "")).trim();
        if (message.length() < 4) throw new ApiException(ErrorCode.VALIDATION);
        long id = jdbc.sql("""
                        INSERT INTO content_reports (student_id, subject_id, item_id, message)
                        VALUES (:st, :su, :item, :msg) RETURNING id
                        """)
                .param("st", actor.id())
                .param("su", subjectId)
                .param("item", String.valueOf(body.get("itemId")))
                .param("msg", message)
                .query(Long.class).single();
        notifyManagers(actor.classId(), subjectId, String.valueOf(body.get("itemId")), message);
        return Map.of("id", id);
    }

    public List<Map<String, Object>> reports(StudentPrincipal actor, long subjectId) {
        readable(actor);
        requireManager(actor, subjectId);
        return jdbc.sql("""
                        SELECT id, item_id, message, created_at, resolved_at
                        FROM content_reports WHERE subject_id = :s ORDER BY id DESC
                        """)
                .param("s", subjectId)
                .query((rs, n) -> map(
                        "id", rs.getLong("id"),
                        "itemId", rs.getString("item_id"),
                        "message", rs.getString("message"),
                        "createdAt", rs.getTimestamp("created_at").toInstant().toString(),
                        "resolvedAt", rs.getTimestamp("resolved_at") == null ? "" : rs.getTimestamp("resolved_at").toInstant().toString()))
                .list();
    }

    @Transactional
    public Map<String, String> resolveReport(StudentPrincipal actor, long reportId) {
        writable(actor);
        Long subjectId = jdbc.sql("SELECT subject_id FROM content_reports WHERE id = :id")
                .param("id", reportId).query(Long.class).optional()
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        requireManager(actor, subjectId);
        jdbc.sql("UPDATE content_reports SET resolved_at = :now, resolved_by = :by WHERE id = :id")
                .param("now", Timestamp.from(clock.now())).param("by", actor.id()).param("id", reportId).update();
        return Map.of("status", "ok");
    }

    public Map<String, Object> stats(StudentPrincipal actor, long subjectId) {
        readable(actor);
        requireManager(actor, subjectId);
        var row = subject(actor.classId(), subjectId);
        int students = jdbc.sql("SELECT COUNT(*) FROM students WHERE class_id = :c AND departed_at IS NULL")
                .param("c", actor.classId()).query(Integer.class).single();
        Instant start = clock.now().minus(Duration.ofDays(7));
        int reviews = jdbc.sql("""
                        SELECT COUNT(*) FROM review_events WHERE subject_id = :s AND client_at >= :start
                        """)
                .param("s", subjectId).param("start", Timestamp.from(start)).query(Integer.class).single();
        int incorrect = jdbc.sql("""
                        SELECT COUNT(*) FROM review_events
                        WHERE subject_id = :s AND client_at >= :start AND result IN ('incorrect', 'again')
                        """)
                .param("s", subjectId).param("start", Timestamp.from(start)).query(Integer.class).single();
        int openReports = jdbc.sql("SELECT COUNT(*) FROM content_reports WHERE subject_id = :s AND resolved_at IS NULL")
                .param("s", subjectId).query(Integer.class).single();
        Instant dayStart = clock.now().truncatedTo(java.time.temporal.ChronoUnit.DAYS);
        int metGoal = jdbc.sql("""
                        SELECT COUNT(*) FROM (
                          SELECT student_id FROM review_events
                          WHERE subject_id = :s AND client_at >= :start
                          GROUP BY student_id
                          HAVING COUNT(*) >= :goal
                        ) t
                        """)
                .param("s", subjectId)
                .param("start", Timestamp.from(dayStart))
                .param("goal", row.classDailyGoal)
                .query(Integer.class).single();
        return map(
                "students", students,
                "reviews7d", reviews,
                "errors7d", incorrect,
                "openReports", openReports,
                "classDailyGoal", row.classDailyGoal,
                "metGoalToday", metGoal);
    }

    public Map<String, Object> progress(StudentPrincipal actor, long subjectId) {
        readable(actor);
        subject(actor.classId(), subjectId);
        var row = subject(actor.classId(), subjectId);
        Instant dayStart = clock.now().truncatedTo(java.time.temporal.ChronoUnit.DAYS);
        int mine = jdbc.sql("""
                        SELECT COUNT(*) FROM review_events
                        WHERE student_id = :st AND subject_id = :su AND client_at >= :start
                        """)
                .param("st", actor.id()).param("su", subjectId).param("start", Timestamp.from(dayStart))
                .query(Integer.class).single();
        int due = jdbc.sql("""
                        SELECT COUNT(*) FROM card_state
                        WHERE student_id = :st AND subject_id = :su AND (due_at IS NULL OR due_at <= :now)
                        """)
                .param("st", actor.id()).param("su", subjectId).param("now", Timestamp.from(clock.now()))
                .query(Integer.class).single();
        int met = jdbc.sql("""
                        SELECT COUNT(*) FROM (
                          SELECT student_id FROM review_events
                          WHERE subject_id = :s AND client_at >= :start
                          GROUP BY student_id HAVING COUNT(*) >= :goal
                        ) t
                        """)
                .param("s", subjectId).param("start", Timestamp.from(dayStart)).param("goal", row.classDailyGoal)
                .query(Integer.class).single();
        int students = jdbc.sql("SELECT COUNT(*) FROM students WHERE class_id = :c AND departed_at IS NULL")
                .param("c", actor.classId()).query(Integer.class).single();
        return map("today", mine, "due", due, "metGoalToday", met, "students", students, "classDailyGoal", row.classDailyGoal);
    }

    @Transactional
    public Map<String, String> grantManager(StudentPrincipal actor, long subjectId, long studentId) {
        writable(actor);
        if (!gate.isAdmin(actor.classId(), actor.id())) throw new ApiException(ErrorCode.DROITS);
        subject(actor.classId(), subjectId);
        jdbc.sql("""
                        INSERT INTO subject_managers (subject_id, student_id, granted_by)
                        VALUES (:s, :st, :g)
                        """)
                .param("s", subjectId).param("st", studentId).param("g", actor.id()).update();
        registry.append(RegistryEvent.SUBJECT_MANAGER_GRANTED, actor.id(), actor.classId(), List.of(studentId),
                Map.of("subjectId", subjectId, "studentId", studentId));
        return Map.of("status", "ok");
    }

    @Transactional
    public Map<String, String> revokeManager(StudentPrincipal actor, long subjectId, long studentId) {
        writable(actor);
        if (!gate.isAdmin(actor.classId(), actor.id())) throw new ApiException(ErrorCode.DROITS);
        jdbc.sql("""
                        UPDATE subject_managers SET revoked_at = :now
                        WHERE subject_id = :s AND student_id = :st AND revoked_at IS NULL
                        """)
                .param("now", Timestamp.from(clock.now())).param("s", subjectId).param("st", studentId).update();
        registry.append(RegistryEvent.SUBJECT_MANAGER_REVOKED, actor.id(), actor.classId(), List.of(studentId),
                Map.of("subjectId", subjectId, "studentId", studentId));
        return Map.of("status", "ok");
    }

    public Map<String, Object> myData(StudentPrincipal actor) {
        readable(actor);
        var events = jdbc.sql("SELECT COUNT(*) FROM review_events WHERE student_id = :s")
                .param("s", actor.id()).query(Integer.class).single();
        return Map.of("events", events);
    }

    private void notifyManagers(long classId, long subjectId, String itemId, String message) {
        List<Long> ids = jdbc.sql("""
                        SELECT student_id FROM subject_managers
                        WHERE subject_id = :s AND revoked_at IS NULL
                        """)
                .param("s", subjectId).query(Long.class).list();
        if (ids.isEmpty()) {
            ids = jdbc.sql("SELECT student_id FROM admin_grants WHERE class_id = :c AND revoked_at IS NULL")
                    .param("c", classId).query(Long.class).list();
        }
        String title = "Signalement Réviser";
        String body = itemId + " : " + message;
        for (Long id : ids) {
            String dedupe = "c:" + classId + ":m:null:v:null:s:" + id + ":t:revise_report:" + clock.now().toEpochMilli() + ":ch:application";
            jdbc.sql("""
                            INSERT INTO notification (
                              meeting_id, vote_id, student_id, notification_type, channel, send_at, sent_at, status, title, body, dedupe_key)
                            VALUES (NULL, NULL, :s, 'revise_report', 'application', :now, :now, 'sent', :title, :body, :d)
                            """)
                    .param("s", id)
                    .param("now", Timestamp.from(clock.now()))
                    .param("title", title)
                    .param("body", body)
                    .param("d", dedupe)
                    .update();
        }
    }

    private void insertPublished(long classId, long authorId, PackArchive.Loaded loaded) {
        String slug = loaded.pack().path("matiere").path("id").asString("");
        String title = loaded.pack().path("matiere").path("titre").asString();
        long subjectId = jdbc.sql("""
                        INSERT INTO subjects (class_id, slug, title, status)
                        VALUES (:c, :slug, :title, 'draft') RETURNING id
                        """)
                .param("c", classId)
                .param("slug", slug)
                .param("title", title)
                .query(Long.class).single();
        String fingerprint = sha256(json.writeValueAsString(loaded.pack()));
        long versionId = jdbc.sql("""
                        INSERT INTO subject_versions (subject_id, version_number, pack, fingerprint, author_id, notes, published)
                        VALUES (:s, 1, CAST(:pack AS jsonb), :fp, :a, 'pack intégré', true) RETURNING id
                        """)
                .param("s", subjectId)
                .param("pack", json.writeValueAsString(loaded.pack()))
                .param("fp", fingerprint)
                .param("a", authorId)
                .query(Long.class).single();
        jdbc.sql("UPDATE subjects SET published_version_id = :v, status = 'published', updated_at = :now WHERE id = :id")
                .param("v", versionId)
                .param("now", Timestamp.from(clock.now()))
                .param("id", subjectId)
                .update();
        registry.append(RegistryEvent.SUBJECT_PUBLISHED, authorId, classId, List.of(authorId),
                Map.of("subjectId", subjectId, "versionId", versionId, "slug", slug, "builtin", true));
    }

    private void refreshBuiltin(long classId, long authorId, PackArchive.Loaded loaded) {
        String slug = loaded.pack().path("matiere").path("id").asString("");
        Long subjectId = jdbc.sql("SELECT id FROM subjects WHERE class_id = :c AND slug = :s AND status <> 'archived'")
                .param("c", classId).param("s", slug).query(Long.class).optional().orElse(null);
        if (subjectId == null) return;
        Long published = jdbc.sql("SELECT published_version_id FROM subjects WHERE id = :id")
                .param("id", subjectId).query(Long.class).optional().orElse(null);
        String fingerprint = sha256(json.writeValueAsString(loaded.pack()));
        if (published != null) {
            String current = jdbc.sql("SELECT fingerprint FROM subject_versions WHERE id = :id")
                    .param("id", published).query(String.class).optional().orElse("");
            if (fingerprint.equals(current)) return;
        }
        int next = jdbc.sql("SELECT COALESCE(MAX(version_number), 0) + 1 FROM subject_versions WHERE subject_id = :id")
                .param("id", subjectId).query(Integer.class).single();
        long versionId = jdbc.sql("""
                        INSERT INTO subject_versions (subject_id, version_number, pack, fingerprint, author_id, notes, published)
                        VALUES (:s, :n, CAST(:pack AS jsonb), :fp, :a, 'pack intégré', true) RETURNING id
                        """)
                .param("s", subjectId)
                .param("n", next)
                .param("pack", json.writeValueAsString(loaded.pack()))
                .param("fp", fingerprint)
                .param("a", authorId)
                .query(Long.class).single();
        jdbc.sql("UPDATE subjects SET title = :t, published_version_id = :v, status = 'published', updated_at = :now WHERE id = :id")
                .param("t", loaded.pack().path("matiere").path("titre").asString())
                .param("v", versionId)
                .param("now", Timestamp.from(clock.now()))
                .param("id", subjectId)
                .update();
        registry.append(RegistryEvent.SUBJECT_PUBLISHED, authorId, classId, List.of(authorId),
                Map.of("subjectId", subjectId, "versionId", versionId, "slug", slug, "builtin", true));
    }

    private JsonNode packOf(long versionId) {
        String raw = jdbc.sql("SELECT pack::text FROM subject_versions WHERE id = :id")
                .param("id", versionId).query(String.class).single();
        return json.readTree(raw);
    }

    private SubjectRow subject(long classId, long id) {
        return jdbc.sql("SELECT id, slug, title, status, published_version_id, class_daily_goal FROM subjects WHERE id = :id AND class_id = :c")
                .param("id", id).param("c", classId)
                .query((rs, n) -> new SubjectRow(
                        rs.getLong("id"),
                        rs.getString("slug"),
                        rs.getString("title"),
                        rs.getString("status"),
                        rs.getObject("published_version_id") == null ? null : rs.getLong("published_version_id"),
                        rs.getInt("class_daily_goal")))
                .optional()
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
    }

    private void readable(StudentPrincipal actor) {
        gate.assertReadable(gate.load(actor.classId()));
    }

    private void writable(StudentPrincipal actor) {
        var info = gate.load(actor.classId());
        gate.assertReadable(info);
        gate.assertWritable(info);
    }

    private void requireManager(StudentPrincipal actor, long subjectId) {
        if (!canManage(actor, subjectId)) throw new ApiException(ErrorCode.DROITS);
    }

    private boolean canManage(StudentPrincipal actor, long subjectId) {
        if (gate.isAdmin(actor.classId(), actor.id())) return true;
        return jdbc.sql("""
                        SELECT 1 FROM subject_managers
                        WHERE subject_id = :s AND student_id = :st AND revoked_at IS NULL
                        """)
                .param("s", subjectId).param("st", actor.id()).query(Integer.class).optional().isPresent();
    }

    private static Map<String, Object> map(Object... pairs) {
        var out = new LinkedHashMap<String, Object>();
        for (int i = 0; i < pairs.length; i += 2) out.put(String.valueOf(pairs[i]), pairs[i + 1]);
        return out;
    }

    private static long asLong(Object value) {
        if (value instanceof Number n) return n.longValue();
        return Long.parseLong(String.valueOf(value));
    }

    private static String emptyToNull(Object value) {
        if (value == null) return null;
        String text = String.valueOf(value);
        return text.isBlank() ? null : text;
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> cast(Map<?, ?> map) {
        return (Map<String, Object>) map;
    }

    private static String sha256(String value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException(exception);
        }
    }

    public record MediaFile(String mime, byte[] bytes) {
    }

    private record SubjectRow(long id, String slug, String title, String status, Long publishedVersionId, int classDailyGoal) {
    }
}
