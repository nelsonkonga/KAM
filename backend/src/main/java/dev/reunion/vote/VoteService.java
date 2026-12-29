package dev.reunion.vote;

import dev.reunion.classroom.ClassGate;
import dev.reunion.clock.AppClock;
import dev.reunion.error.ApiException;
import dev.reunion.error.ErrorCode;
import dev.reunion.notification.VoteNotifications;
import dev.reunion.registry.Registry;
import dev.reunion.registry.RegistryEvent;
import dev.reunion.security.StudentPrincipal;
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
public class VoteService implements SuccessionVote {
    private final JdbcClient jdbc;
    private final ClassGate gate;
    private final Registry registry;
    private final AppClock clock;
    private final VoteNotifications notifications;

    public VoteService(JdbcClient jdbc, ClassGate gate, Registry registry, AppClock clock, VoteNotifications notifications) {
        this.jdbc = jdbc;
        this.gate = gate;
        this.registry = registry;
        this.clock = clock;
        this.notifications = notifications;
    }

    @Override
    @Transactional
    public void open(long groupId, long actorId) {
        var group = jdbc.sql("SELECT class_id, chief_id FROM project_group WHERE id = :id")
                .param("id", groupId)
                .query((rs, n) -> new long[]{rs.getLong(1), rs.getLong(2)})
                .single();
        var options = jdbc.sql("""
                        SELECT s.id::text
                        FROM group_members m JOIN students s ON s.id = m.student_id
                        WHERE m.group_id = :g AND m.left_at IS NULL AND s.active
                        ORDER BY s.id
                        """)
                .param("g", groupId)
                .query(String.class)
                .list();
        long classId = group[0];
        launch(classId, actorId, "group", groupId, "chief_succession", "chief_succession", options, 48, "ordinary");
    }

    @Transactional
    public long launch(StudentPrincipal actor, String level, Long groupId, String topic, String question, List<String> options, int durationHours) {
        if (topic != null && !"ordinary".equals(topic)) {
            throw new ApiException(ErrorCode.SUJET_INTERDIT);
        }
        gate.assertWritable(gate.load(actor.classId()));
        if ("class".equals(level)) {
            if (!gate.isAdmin(actor.classId(), actor.id())) {
                throw new ApiException(ErrorCode.DROITS);
            }
            return launch(actor.classId(), actor.id(), "class", null, "ordinary", question, options, durationHours, "ordinary");
        }
        if (!"group".equals(level) || groupId == null) {
            throw new ApiException(ErrorCode.FORME);
        }
        long chief = jdbc.sql("SELECT chief_id FROM project_group WHERE id = :id AND class_id = :classId AND status = 'validated'")
                .param("id", groupId).param("classId", actor.classId())
                .query(Long.class).optional().orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        if (chief != actor.id()) {
            throw new ApiException(ErrorCode.DROITS);
        }
        return launch(actor.classId(), actor.id(), "group", groupId, "ordinary", question, options, durationHours, "ordinary");
    }

    private long launch(long classId, long actorId, String level, Long groupId, String purpose, String question, List<String> options, int durationHours, String topic) {
        if (question == null || question.isBlank() || options == null || options.stream().distinct().count() < 2) {
            throw new ApiException(ErrorCode.FORME);
        }
        if (durationHours < 24 || durationHours > 24 * 7) {
            throw new ApiException(ErrorCode.FORME);
        }
        Instant start = clock.now();
        Instant deadline = start.plus(Duration.ofHours(durationHours));
        String json = options.stream().distinct().map(option -> "\"" + option.replace("\"", "") + "\"").toList().toString().replace(" ", "");
        // List.toString is [a, b] with spaces. Build a JSON array explicitly.
        json = toJsonArray(options.stream().distinct().toList());
        long voteId = jdbc.sql("""
                        INSERT INTO vote (class_id, level, group_id, launched_by, question, options, purpose, topic, starts_at, deadline, status)
                        VALUES (:classId, :level, :groupId, :actor, :question, CAST(:options AS jsonb), :purpose, :topic, :start, :deadline, 'open')
                        RETURNING id
                        """)
                .param("classId", classId)
                .param("level", level)
                .param("groupId", groupId)
                .param("actor", actorId)
                .param("question", question.trim())
                .param("options", json)
                .param("purpose", purpose)
                .param("topic", topic)
                .param("start", Timestamp.from(start))
                .param("deadline", Timestamp.from(deadline))
                .query(Long.class)
                .single();
        List<Long> eligible = "class".equals(level)
                ? jdbc.sql("SELECT id FROM students WHERE class_id = :id AND active").param("id", classId).query(Long.class).list()
                : jdbc.sql("""
                        SELECT student_id FROM group_members m
                        JOIN students s ON s.id = m.student_id
                        WHERE m.group_id = :g AND m.left_at IS NULL AND s.active
                        """).param("g", groupId).query(Long.class).list();
        for (Long studentId : eligible) {
            jdbc.sql("INSERT INTO vote_eligible (vote_id, student_id) VALUES (:v, :s)")
                    .param("v", voteId).param("s", studentId).update();
        }
        registry.append(RegistryEvent.VOTE_LAUNCHED, actorId, classId, eligible,
                Map.of("voteId", voteId, "level", level, "purpose", purpose));
        notifications.voteOpened(voteId);
        return voteId;
    }

    @Transactional
    public void cast(StudentPrincipal actor, long voteId, String option) {
        gate.assertWritable(gate.load(actor.classId()));
        var vote = load(actor.classId(), voteId);
        if (!"open".equals(vote.status)) {
            throw new ApiException(ErrorCode.FORME);
        }
        if (clock.now().isAfter(vote.deadline)) {
            close(voteId, actor.classId());
            throw new ApiException(ErrorCode.HORS_DELAI);
        }
        boolean eligible = jdbc.sql("SELECT 1 FROM vote_eligible WHERE vote_id = :v AND student_id = :s")
                .param("v", voteId).param("s", actor.id()).query(Integer.class).optional().isPresent();
        if (!eligible || !vote.options.contains(option)) {
            throw new ApiException(ErrorCode.DROITS);
        }
        jdbc.sql("""
                        INSERT INTO vote_ballot (vote_id, student_id, option_key, cast_at)
                        VALUES (:v, :s, :option, :now)
                        """)
                .param("v", voteId).param("s", actor.id()).param("option", option).param("now", Timestamp.from(clock.now()))
                .update();
        registry.append(RegistryEvent.VOTE_CAST, actor.id(), actor.classId(), List.of(actor.id()),
                Map.of("voteId", voteId, "option", option));
        int ballots = jdbc.sql("SELECT count(*) FROM vote_ballot WHERE vote_id = :id").param("id", voteId).query(Integer.class).single();
        int electorate = jdbc.sql("SELECT count(*) FROM vote_eligible WHERE vote_id = :id").param("id", voteId).query(Integer.class).single();
        if (ballots >= electorate) {
            close(voteId, actor.classId());
        }
    }

    @Transactional
    public void closeDue() {
        var ids = jdbc.sql("""
                        SELECT id, class_id FROM vote
                        WHERE status = 'open' AND deadline <= :now
                        """)
                .param("now", Timestamp.from(clock.now()))
                .query((rs, n) -> new long[]{rs.getLong(1), rs.getLong(2)})
                .list();
        for (long[] row : ids) {
            close(row[0], row[1]);
        }
    }

    public List<Map<String, Object>> list(StudentPrincipal actor) {
        gate.assertReadable(gate.load(actor.classId()));
        return jdbc.sql("""
                        SELECT v.id, v.level, v.group_id, v.question, v.status, v.deadline, v.tied, v.result_option, v.purpose
                        FROM vote v
                        WHERE v.class_id = :id
                          AND (
                            v.level = 'class'
                            OR EXISTS (
                              SELECT 1 FROM admin_grants g
                              WHERE g.class_id = v.class_id AND g.student_id = :me AND g.revoked_at IS NULL
                            )
                            OR EXISTS (
                              SELECT 1 FROM group_members m
                              WHERE m.group_id = v.group_id AND m.student_id = :me AND m.left_at IS NULL
                            )
                          )
                        ORDER BY v.deadline DESC
                        """)
                .param("id", actor.classId())
                .param("me", actor.id())
                .query((rs, n) -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", rs.getLong("id"));
                    row.put("level", rs.getString("level"));
                    row.put("groupId", rs.getObject("group_id"));
                    row.put("question", rs.getString("question"));
                    row.put("status", rs.getString("status"));
                    row.put("deadline", rs.getTimestamp("deadline").toInstant().toString());
                    row.put("tied", rs.getBoolean("tied"));
                    row.put("resultOption", rs.getString("result_option"));
                    row.put("purpose", rs.getString("purpose"));
                    return row;
                })
                .list();
    }

    public Map<String, Object> detail(StudentPrincipal actor, long voteId) {
        gate.assertReadable(gate.load(actor.classId()));
        assertVisible(actor, voteId);
        var vote = load(actor.classId(), voteId);
        var counts = jdbc.sql("""
                        SELECT option_key, count(*) AS n FROM vote_ballot WHERE vote_id = :id GROUP BY option_key
                        """)
                .param("id", voteId)
                .query((rs, n) -> Map.<String, Object>of("option", rs.getString(1), "count", rs.getInt(2)))
                .list();
        var nonVoters = jdbc.sql("""
                        SELECT e.student_id FROM vote_eligible e
                        WHERE e.vote_id = :id
                          AND NOT EXISTS (SELECT 1 FROM vote_ballot b WHERE b.vote_id = e.vote_id AND b.student_id = e.student_id)
                        ORDER BY e.student_id
                        """)
                .param("id", voteId).query(Long.class).list();
        var body = new LinkedHashMap<String, Object>();
        body.put("id", vote.id);
        body.put("question", vote.question);
        body.put("options", vote.options);
        body.put("status", vote.status);
        body.put("tied", vote.tied);
        body.put("resultOption", vote.result);
        body.put("purpose", vote.purpose);
        body.put("counts", counts);
        body.put("nonVoters", "closed".equals(vote.status) ? nonVoters : List.of());
        body.put("deadline", vote.deadline.toString());
        return body;
    }

    private void close(long voteId, long classId) {
        var counts = jdbc.sql("SELECT option_key, count(*) AS n FROM vote_ballot WHERE vote_id = :id GROUP BY option_key ORDER BY n DESC, option_key")
                .param("id", voteId)
                .query((rs, n) -> new Object[]{rs.getString(1), rs.getInt(2)})
                .list();
        boolean tied = false;
        String winner = null;
        if (!counts.isEmpty()) {
            int best = (Integer) counts.get(0)[1];
            long ties = counts.stream().filter(row -> (Integer) row[1] == best).count();
            if (ties > 1) {
                tied = true;
            } else {
                winner = (String) counts.get(0)[0];
            }
        } else {
            tied = true;
        }
        jdbc.sql("""
                        UPDATE vote SET status = 'closed', tied = :tied, result_option = :winner, closed_at = :now
                        WHERE id = :id AND status = 'open'
                        """)
                .param("tied", tied)
                .param("winner", winner)
                .param("now", Timestamp.from(clock.now()))
                .param("id", voteId)
                .update();
        var missing = jdbc.sql("""
                        SELECT e.student_id FROM vote_eligible e
                        WHERE e.vote_id = :id
                          AND NOT EXISTS (SELECT 1 FROM vote_ballot b WHERE b.vote_id = e.vote_id AND b.student_id = e.student_id)
                        """)
                .param("id", voteId).query(Long.class).list();
        for (Long studentId : missing) {
            registry.append(RegistryEvent.NON_VOTER_RECORDED, null, classId, List.of(studentId),
                    Map.of("voteId", voteId, "studentId", studentId));
        }
        registry.append(RegistryEvent.VOTE_CLOSED, null, classId, eligibleIds(voteId),
                Map.of("voteId", voteId, "tied", tied, "resultOption", winner == null ? "" : winner));
        if (winner != null) {
            var purpose = jdbc.sql("SELECT purpose, group_id FROM vote WHERE id = :id")
                    .param("id", voteId)
                    .query((rs, n) -> new Object[]{rs.getString(1), rs.getObject(2)})
                    .single();
            if ("chief_succession".equals(purpose[0]) && purpose[1] != null) {
                long groupId = ((Number) purpose[1]).longValue();
                long chiefId = Long.parseLong(winner);
                jdbc.sql("UPDATE group_members SET role = 'member' WHERE group_id = :g AND role = 'chief' AND left_at IS NULL")
                        .param("g", groupId).update();
                jdbc.sql("UPDATE group_members SET role = 'chief' WHERE group_id = :g AND student_id = :s AND left_at IS NULL")
                        .param("g", groupId).param("s", chiefId).update();
                jdbc.sql("UPDATE project_group SET chief_id = :s WHERE id = :g").param("s", chiefId).param("g", groupId).update();
                registry.append(RegistryEvent.CHIEF_DESIGNATED, null, classId, List.of(chiefId),
                        Map.of("groupId", groupId, "chiefId", chiefId, "voteId", voteId));
            }
        }
    }

    private List<Long> eligibleIds(long voteId) {
        return jdbc.sql("SELECT student_id FROM vote_eligible WHERE vote_id = :id").param("id", voteId).query(Long.class).list();
    }

    private void assertVisible(StudentPrincipal actor, long voteId) {
        var meta = jdbc.sql("SELECT level, group_id FROM vote WHERE id = :id AND class_id = :classId")
                .param("id", voteId)
                .param("classId", actor.classId())
                .query((rs, n) -> new Object[]{rs.getString("level"), rs.getObject("group_id")})
                .optional()
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        if ("class".equals(meta[0]) || gate.isAdmin(actor.classId(), actor.id())) {
            return;
        }
        long groupId = ((Number) meta[1]).longValue();
        boolean member = jdbc.sql("""
                        SELECT 1 FROM group_members
                        WHERE group_id = :g AND student_id = :s AND left_at IS NULL
                        """)
                .param("g", groupId).param("s", actor.id())
                .query(Integer.class).optional().isPresent();
        if (!member) {
            throw new ApiException(ErrorCode.DROITS);
        }
    }

    private VoteRow load(long classId, long voteId) {
        return jdbc.sql("""
                        SELECT id, question, options::text, status, tied, result_option, purpose, deadline
                        FROM vote WHERE id = :id AND class_id = :classId
                        """)
                .param("id", voteId)
                .param("classId", classId)
                .query((rs, n) -> new VoteRow(
                        rs.getLong("id"),
                        rs.getString("question"),
                        parseOptions(rs.getString("options")),
                        rs.getString("status"),
                        rs.getBoolean("tied"),
                        rs.getString("result_option"),
                        rs.getString("purpose"),
                        rs.getTimestamp("deadline").toInstant()))
                .optional()
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
    }

    private static List<String> parseOptions(String json) {
        String body = json.trim();
        if (body.startsWith("[")) {
            body = body.substring(1);
        }
        if (body.endsWith("]")) {
            body = body.substring(0, body.length() - 1);
        }
        if (body.isBlank()) {
            return List.of();
        }
        var options = new ArrayList<String>();
        for (String part : body.split(",")) {
            String value = part.trim();
            if (value.startsWith("\"")) {
                value = value.substring(1, value.length() - 1);
            }
            options.add(value);
        }
        return options;
    }

    private static String toJsonArray(List<String> options) {
        var builder = new StringBuilder("[");
        for (int i = 0; i < options.size(); i++) {
            if (i > 0) {
                builder.append(',');
            }
            builder.append('"').append(options.get(i).replace("\\", "\\\\").replace("\"", "\\\"")).append('"');
        }
        return builder.append(']').toString();
    }

    private record VoteRow(long id, String question, List<String> options, String status, boolean tied, String result, String purpose, Instant deadline) {
    }
}
