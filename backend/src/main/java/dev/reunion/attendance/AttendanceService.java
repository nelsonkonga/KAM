package dev.reunion.attendance;

import com.lowagie.text.Document;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.Paragraph;
import com.lowagie.text.pdf.PdfWriter;
import dev.reunion.classroom.ClassGate;
import dev.reunion.clock.AppClock;
import dev.reunion.error.ApiException;
import dev.reunion.error.ErrorCode;
import dev.reunion.registry.Registry;
import dev.reunion.registry.RegistryEvent;
import dev.reunion.security.StudentPrincipal;
import dev.reunion.text.Texts;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class AttendanceService {
    private final JdbcClient jdbc;
    private final ClassGate gate;
    private final Registry registry;
    private final AppClock clock;
    private final Texts texts;

    public AttendanceService(JdbcClient jdbc, ClassGate gate, Registry registry, AppClock clock, Texts texts) {
        this.jdbc = jdbc;
        this.gate = gate;
        this.registry = registry;
        this.clock = clock;
        this.texts = texts;
    }

    public record Entry(long studentId, boolean present) {
    }

    public Map<String, Object> sheet(StudentPrincipal actor, long meetingId) {
        gate.assertReadable(gate.load(actor.classId()));
        var meeting = loadMeeting(actor, meetingId);
        requireReader(actor, meeting);
        return render(actor, meeting);
    }

    @Transactional
    public Map<String, Object> record(StudentPrincipal actor, long meetingId, List<Entry> entries, String reason) {
        var info = gate.load(actor.classId());
        gate.assertWritable(info);
        var meeting = loadMeeting(actor, meetingId);
        Instant now = clock.now();
        if (now.isBefore(meeting.endsAt)) {
            throw new ApiException(ErrorCode.HORS_DELAI);
        }
        boolean exists = count(meetingId) > 0;
        boolean responsible = isResponsible(actor, meeting);
        boolean admin = gate.isAdmin(actor.classId(), actor.id());
        if (!exists) {
            boolean inEntry = !now.isAfter(meeting.entryDeadline);
            boolean inCorrection = now.isAfter(meeting.entryDeadline) && !now.isAfter(meeting.correctionDeadline);
            if (responsible && inEntry) {
                // initial entry
            } else if (admin && inCorrection) {
                // forgotten sheet, admin fills during the correction window
            } else if (responsible && inCorrection) {
                // still the first write, during the correction window
            } else {
                throw new ApiException(ErrorCode.HORS_DELAI);
            }
        } else {
            if (!responsible) {
                throw new ApiException(ErrorCode.DROITS);
            }
            if (now.isAfter(meeting.correctionDeadline)) {
                throw new ApiException(ErrorCode.HORS_DELAI);
            }
            if (reason == null || reason.isBlank()) {
                throw new ApiException(ErrorCode.FORME);
            }
        }
        var expected = participantIds(meetingId);
        if (entries == null || entries.size() != expected.size()) {
            throw new ApiException(ErrorCode.FORME);
        }
        var incoming = new LinkedHashMap<Long, Boolean>();
        for (Entry entry : entries) {
            incoming.put(entry.studentId(), entry.present());
        }
        if (!incoming.keySet().containsAll(expected) || incoming.size() != expected.size()) {
            throw new ApiException(ErrorCode.FORME);
        }
        var previous = existing(meetingId);
        if (exists) {
            for (var entry : incoming.entrySet()) {
                jdbc.sql("""
                                UPDATE attendance
                                SET present = :present, recorded_by = :by, recorded_at = :now, correction_reason = :reason
                                WHERE meeting_id = :m AND student_id = :s
                                """)
                        .param("present", entry.getValue())
                        .param("by", actor.id())
                        .param("now", Timestamp.from(now))
                        .param("reason", reason)
                        .param("m", meetingId)
                        .param("s", entry.getKey())
                        .update();
            }
            registry.append(RegistryEvent.ATTENDANCE_CORRECTED, actor.id(), actor.classId(), expected,
                    Map.of("meetingId", meetingId, "old", previous, "new", incoming, "reason", reason));
        } else {
            for (var entry : incoming.entrySet()) {
                jdbc.sql("""
                                INSERT INTO attendance (meeting_id, student_id, present, recorded_by, recorded_at, correction_deadline)
                                VALUES (:m, :s, :present, :by, :now, :deadline)
                                """)
                        .param("m", meetingId)
                        .param("s", entry.getKey())
                        .param("present", entry.getValue())
                        .param("by", actor.id())
                        .param("now", Timestamp.from(now))
                        .param("deadline", Timestamp.from(meeting.correctionDeadline))
                        .update();
            }
            jdbc.sql("UPDATE meeting SET status = 'finished' WHERE id = :id AND status = 'announced'")
                    .param("id", meetingId).update();
            registry.append(RegistryEvent.ATTENDANCE_RECORDED, actor.id(), actor.classId(), expected,
                    Map.of("meetingId", meetingId, "present", incoming));
        }
        return render(actor, meeting);
    }

    public String textExport(StudentPrincipal actor, long meetingId) {
        var info = gate.load(actor.classId());
        var meeting = loadMeeting(actor, meetingId);
        if (!isResponsible(actor, meeting)) {
            throw new ApiException(ErrorCode.DROITS);
        }
        var sheet = render(actor, meeting);
        if (count(meetingId) == 0) {
            throw new ApiException(ErrorCode.NOT_RECORDED);
        }
        var builder = new StringBuilder();
        builder.append(texts.text("pdf.group", actor.language())).append(": ").append(meeting.groupName).append('\n');
        builder.append(texts.text("pdf.title", actor.language())).append(": ").append(meeting.title).append('\n');
        builder.append(texts.text("pdf.when", actor.language())).append(": ")
                .append(texts.when(meeting.startsAt, actor.language(), info.zone()))
                .append(" – ")
                .append(texts.when(meeting.endsAt, actor.language(), info.zone()))
                .append('\n');
        builder.append(texts.text("pdf.present", actor.language())).append('\n');
        for (var row : cast(sheet.get("present"))) {
            builder.append("- ").append(row.get("fullName")).append(mark(row, actor.language())).append('\n');
        }
        builder.append(texts.text("pdf.absent", actor.language())).append('\n');
        for (var row : cast(sheet.get("absent"))) {
            builder.append("- ").append(row.get("fullName")).append(mark(row, actor.language())).append('\n');
        }
        builder.append(Boolean.TRUE.equals(sheet.get("locked"))
                ? texts.text("pdf.locked", actor.language())
                : texts.text("pdf.open", actor.language())).append('\n');
        builder.append(texts.text("pdf.generated", actor.language())).append(": ")
                .append(texts.when(clock.now(), actor.language(), info.zone())).append('\n');
        return builder.toString();
    }

    public byte[] pdfExport(StudentPrincipal actor, long meetingId) {
        String text = textExport(actor, meetingId);
        try {
            var out = new ByteArrayOutputStream();
            var document = new Document();
            PdfWriter.getInstance(document, out);
            document.open();
            var font = FontFactory.getFont(FontFactory.HELVETICA, 12, Font.NORMAL);
            for (String line : text.split("\n")) {
                document.add(new Paragraph(line, font));
            }
            document.close();
            return out.toByteArray();
        } catch (Exception exception) {
            throw new ApiException(ErrorCode.FORME);
        }
    }

    private Map<String, Object> render(StudentPrincipal actor, MeetingRow meeting) {
        var rows = jdbc.sql("""
                        SELECT a.student_id, s.full_name, a.present, mp.conflict_accepted
                        FROM attendance a
                        JOIN students s ON s.id = a.student_id
                        JOIN meeting_participants mp ON mp.meeting_id = a.meeting_id AND mp.student_id = a.student_id
                        WHERE a.meeting_id = :id
                        ORDER BY s.full_name
                        """)
                .param("id", meeting.id)
                .query((rs, n) -> {
                    var row = new LinkedHashMap<String, Object>();
                    row.put("studentId", rs.getLong("student_id"));
                    row.put("fullName", rs.getString("full_name"));
                    row.put("present", rs.getBoolean("present"));
                    row.put("conflictAccepted", rs.getBoolean("conflict_accepted"));
                    return row;
                })
                .list();
        var present = new ArrayList<Map<String, Object>>();
        var absent = new ArrayList<Map<String, Object>>();
        for (var row : rows) {
            if (Boolean.TRUE.equals(row.get("present"))) {
                present.add(row);
            } else {
                absent.add(row);
            }
        }
        boolean locked = clock.now().isAfter(meeting.correctionDeadline);
        return Map.of(
                "meetingId", meeting.id,
                "recorded", !rows.isEmpty(),
                "locked", locked,
                "entryDeadline", meeting.entryDeadline.toString(),
                "correctionDeadline", meeting.correctionDeadline.toString(),
                "present", present,
                "absent", absent);
    }

    private String mark(Map<String, Object> row, String language) {
        if (Boolean.TRUE.equals(row.get("conflictAccepted"))) {
            return " (" + texts.text("pdf.conflict", language) + ")";
        }
        return "";
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> cast(Object value) {
        return (List<Map<String, Object>>) value;
    }

    private boolean isResponsible(StudentPrincipal actor, MeetingRow meeting) {
        return actor.id() == meeting.chiefId || (meeting.takerId != null && actor.id() == meeting.takerId);
    }

    private void requireReader(StudentPrincipal actor, MeetingRow meeting) {
        if (!isResponsible(actor, meeting) && !isMember(meeting.groupId, actor.id())) {
            throw new ApiException(ErrorCode.DROITS);
        }
    }

    private boolean isMember(long groupId, long studentId) {
        return jdbc.sql("SELECT 1 FROM group_members WHERE group_id = :g AND student_id = :s AND left_at IS NULL")
                .param("g", groupId).param("s", studentId).query(Integer.class).optional().isPresent();
    }

    private int count(long meetingId) {
        return jdbc.sql("SELECT count(*) FROM attendance WHERE meeting_id = :id")
                .param("id", meetingId).query(Integer.class).single();
    }

    private Map<Long, Boolean> existing(long meetingId) {
        var map = new LinkedHashMap<Long, Boolean>();
        jdbc.sql("SELECT student_id, present FROM attendance WHERE meeting_id = :id")
                .param("id", meetingId)
                .query((rs, n) -> map.put(rs.getLong(1), rs.getBoolean(2)))
                .list();
        return map;
    }

    private List<Long> participantIds(long meetingId) {
        return jdbc.sql("SELECT student_id FROM meeting_participants WHERE meeting_id = :id AND removed_at IS NULL")
                .param("id", meetingId).query(Long.class).list();
    }

    private MeetingRow loadMeeting(StudentPrincipal actor, long meetingId) {
        return jdbc.sql("""
                        SELECT m.id, m.group_id, g.class_id, g.name, g.chief_id, g.attendance_taker_id,
                               m.title, m.starts_at, m.ends_at, m.attendance_entry_deadline, m.attendance_correction_deadline
                        FROM meeting m JOIN project_group g ON g.id = m.group_id
                        WHERE m.id = :id
                        """)
                .param("id", meetingId)
                .query((rs, n) -> new MeetingRow(
                        rs.getLong("id"),
                        rs.getLong("group_id"),
                        rs.getLong("class_id"),
                        rs.getString("name"),
                        rs.getLong("chief_id"),
                        (Long) rs.getObject("attendance_taker_id"),
                        rs.getString("title"),
                        rs.getTimestamp("starts_at").toInstant(),
                        rs.getTimestamp("ends_at").toInstant(),
                        rs.getTimestamp("attendance_entry_deadline").toInstant(),
                        rs.getTimestamp("attendance_correction_deadline").toInstant()))
                .optional()
                .filter(row -> row.classId == actor.classId())
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
    }

    private record MeetingRow(
            long id, long groupId, long classId, String groupName, long chiefId, Long takerId,
            String title, Instant startsAt, Instant endsAt, Instant entryDeadline, Instant correctionDeadline) {
    }
}
