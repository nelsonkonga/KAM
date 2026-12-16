package dev.reunion.classroom;

import dev.reunion.clock.AppClock;
import dev.reunion.error.ApiException;
import dev.reunion.error.ErrorCode;
import dev.reunion.registry.Registry;
import dev.reunion.registry.RegistryEvent;
import dev.reunion.security.StudentPrincipal;
import dev.reunion.time.TimeRules;
import dev.reunion.viability.StructuralChangeListener;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.WorkbookFactory;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class ClassService {
    private final JdbcClient jdbc;
    private final ClassGate gate;
    private final Registry registry;
    private final AppClock clock;
    private final StructuralChangeListener structural;

    public ClassService(JdbcClient jdbc, ClassGate gate, Registry registry, AppClock clock, StructuralChangeListener structural) {
        this.jdbc = jdbc;
        this.gate = gate;
        this.registry = registry;
        this.clock = clock;
        this.structural = structural;
    }

    public record Block(long id, int dayOfWeek, int startBlock, int endBlock, String label) {
    }

    public Map<String, Object> describe(StudentPrincipal actor) {
        var info = gate.load(actor.classId());
        gate.assertReadable(info);
        return Map.of(
                "id", info.id(),
                "name", info.name(),
                "timezone", info.zone().getId(),
                "ownerId", info.ownerId(),
                "status", info.status(),
                "freeBlocks", freeBlocks(info.id()),
                "archivedAt", info.archivedAt() == null ? "" : info.archivedAt().toString(),
                "accessRemovedAt", info.accessRemovedAt() == null ? "" : info.accessRemovedAt().toString());
    }

    public Map<String, Object> parameters(StudentPrincipal actor) {
        var info = gate.load(actor.classId());
        gate.assertReadable(info);
        if (!gate.isAdmin(actor.classId(), actor.id())) {
            throw new ApiException(ErrorCode.DROITS);
        }
        String invite = jdbc.sql("SELECT invite_code FROM classrooms WHERE id = :id")
                .param("id", info.id()).query(String.class).single();
        return Map.of(
                "announcementDelayBlocks", info.delayBlocks(),
                "finalReminderMinutes", info.reminderMinutes(),
                "emergencyWeeklyQuota", info.emergencyQuota(),
                "saturationAlertThreshold", info.saturationThreshold(),
                "accessRetentionMonths", info.retentionMonths(),
                "timezone", info.zone().getId(),
                "inviteCode", invite);
    }

    @Transactional
    public Map<String, Object> rotateInvite(StudentPrincipal actor) {
        gate.requireAdmin(actor);
        String code = newInviteCode();
        jdbc.sql("UPDATE classrooms SET invite_code = :code WHERE id = :id")
                .param("code", code)
                .param("id", actor.classId())
                .update();
        return Map.of("inviteCode", code);
    }

    private static String newInviteCode() {
        String alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        java.security.SecureRandom random = new java.security.SecureRandom();
        StringBuilder builder = new StringBuilder(8);
        for (int i = 0; i < 8; i += 1) {
            builder.append(alphabet.charAt(random.nextInt(alphabet.length())));
        }
        return builder.toString();
    }

    public List<Block> timetable(StudentPrincipal actor) {
        gate.assertReadable(gate.load(actor.classId()));
        return blocks(actor.classId());
    }

    public List<Map<String, Object>> students(StudentPrincipal actor) {
        gate.assertReadable(gate.load(actor.classId()));
        return jdbc.sql("""
                        SELECT id, full_name, email::text AS email, active, matricule, phone
                        FROM students WHERE class_id = :classId ORDER BY full_name
                        """)
                .param("classId", actor.classId())
                .query((rs, n) -> {
                    java.util.Map<String, Object> row = new java.util.LinkedHashMap<>();
                    row.put("id", rs.getLong("id"));
                    row.put("fullName", rs.getString("full_name"));
                    row.put("email", rs.getString("email"));
                    row.put("active", rs.getBoolean("active"));
                    row.put("matricule", rs.getString("matricule"));
                    row.put("phone", rs.getString("phone"));
                    return row;
                })
                .list();
    }

    @Transactional
    public void importTimetable(StudentPrincipal actor, MultipartFile file) {
        gate.requireAdmin(actor);
        if (file == null || file.isEmpty()) {
            throw new ApiException(ErrorCode.VALIDATION, Map.of("fields", List.of("file")));
        }
        List<Parsed> parsed;
        try {
            String name = file.getOriginalFilename() == null ? "" : file.getOriginalFilename().toLowerCase(Locale.ROOT);
            parsed = name.endsWith(".xlsx") ? parseXlsx(file) : parseCsv(file);
        } catch (ApiException exception) {
            throw exception;
        } catch (Exception exception) {
            throw new ApiException(ErrorCode.FORME);
        }
        replaceBlocks(actor, parsed);
    }

    @Transactional
    public Block addBlock(StudentPrincipal actor, int day, String start, String end, String label) {
        gate.requireAdmin(actor);
        var parsed = parseRow(dayName(day), start, end, label);
        long id = jdbc.sql("""
                        INSERT INTO timetable_block (class_id, day_of_week, start_block, end_block, label)
                        VALUES (:classId, :day, :start, :end, :label) RETURNING id
                        """)
                .param("classId", actor.classId())
                .param("day", parsed.day)
                .param("start", parsed.start)
                .param("end", parsed.end)
                .param("label", parsed.label)
                .query(Long.class)
                .single();
        changed(actor);
        return new Block(id, parsed.day, parsed.start, parsed.end, parsed.label);
    }

    @Transactional
    public void deleteBlock(StudentPrincipal actor, long blockId) {
        gate.requireAdmin(actor);
        int updated = jdbc.sql("DELETE FROM timetable_block WHERE id = :id AND class_id = :classId")
                .param("id", blockId)
                .param("classId", actor.classId())
                .update();
        if (updated == 0) {
            throw new ApiException(ErrorCode.NOT_FOUND);
        }
        changed(actor);
    }

    @Transactional
    public void updateParameters(StudentPrincipal actor, Map<String, Object> body) {
        var info = gate.load(actor.classId());
        if (!gate.isAdmin(actor.classId(), actor.id())) {
            throw new ApiException(ErrorCode.DROITS);
        }
        gate.assertWritable(info);
        var oldValues = new LinkedHashMap<String, Object>();
        var newValues = new LinkedHashMap<String, Object>();
        if (body.containsKey("announcementDelayBlocks")) {
            int value = number(body.get("announcementDelayBlocks"));
            if (value < 0) {
                throw new ApiException(ErrorCode.FORME);
            }
            oldValues.put("announcementDelayBlocks", info.delayBlocks());
            newValues.put("announcementDelayBlocks", value);
            jdbc.sql("UPDATE classrooms SET announcement_delay_blocks = :value WHERE id = :id")
                    .param("value", value).param("id", info.id()).update();
        }
        if (body.containsKey("finalReminderMinutes")) {
            int value = number(body.get("finalReminderMinutes"));
            if (value < 0) {
                throw new ApiException(ErrorCode.FORME);
            }
            oldValues.put("finalReminderMinutes", info.reminderMinutes());
            newValues.put("finalReminderMinutes", value);
            jdbc.sql("UPDATE classrooms SET final_reminder_minutes = :value WHERE id = :id")
                    .param("value", value).param("id", info.id()).update();
        }
        if (body.containsKey("emergencyWeeklyQuota")) {
            int value = number(body.get("emergencyWeeklyQuota"));
            if (value < 0) {
                throw new ApiException(ErrorCode.FORME);
            }
            oldValues.put("emergencyWeeklyQuota", info.emergencyQuota());
            newValues.put("emergencyWeeklyQuota", value);
            jdbc.sql("UPDATE classrooms SET emergency_weekly_quota = :value WHERE id = :id")
                    .param("value", value).param("id", info.id()).update();
        }
        if (body.containsKey("saturationAlertThreshold")) {
            double value = Double.parseDouble(body.get("saturationAlertThreshold").toString());
            if (value < 0 || value > 1) {
                throw new ApiException(ErrorCode.FORME);
            }
            oldValues.put("saturationAlertThreshold", info.saturationThreshold());
            newValues.put("saturationAlertThreshold", value);
            jdbc.sql("UPDATE classrooms SET saturation_alert_threshold = :value WHERE id = :id")
                    .param("value", value).param("id", info.id()).update();
        }
        if (body.containsKey("accessRetentionMonths")) {
            int value = number(body.get("accessRetentionMonths"));
            if (value < 1) {
                throw new ApiException(ErrorCode.FORME);
            }
            oldValues.put("accessRetentionMonths", info.retentionMonths());
            newValues.put("accessRetentionMonths", value);
            jdbc.sql("UPDATE classrooms SET access_retention_months = :value WHERE id = :id")
                    .param("value", value).param("id", info.id()).update();
        }
        if (body.containsKey("timezone")) {
            String zone = String.valueOf(body.get("timezone"));
            try {
                ZoneId.of(zone);
            } catch (Exception exception) {
                throw new ApiException(ErrorCode.FORME);
            }
            oldValues.put("timezone", info.zone().getId());
            newValues.put("timezone", zone);
            jdbc.sql("UPDATE classrooms SET timezone = :value WHERE id = :id")
                    .param("value", zone).param("id", info.id()).update();
        }
        if (newValues.isEmpty()) {
            throw new ApiException(ErrorCode.FORME);
        }
        registry.append(RegistryEvent.CLASS_PARAM_CHANGED, actor.id(), info.id(), List.of(actor.id()),
                Map.of("old", oldValues, "new", newValues));
    }

    @Transactional
    public void archive(StudentPrincipal actor) {
        var info = gate.load(actor.classId());
        if (!gate.isAdmin(actor.classId(), actor.id())) {
            throw new ApiException(ErrorCode.DROITS);
        }
        if (info.archived()) {
            throw new ApiException(ErrorCode.ARCHIVED);
        }
        Instant now = clock.now();
        jdbc.sql("UPDATE classrooms SET status = 'archived', archived_at = :now WHERE id = :id")
                .param("now", Timestamp.from(now))
                .param("id", info.id())
                .update();
        registry.append(RegistryEvent.CLASS_PARAM_CHANGED, actor.id(), info.id(), List.of(actor.id()),
                Map.of("old", Map.of("status", "active"), "new", Map.of("status", "archived")));
    }

    public int freeBlocks(long classId) {
        var courses = jdbc.sql("""
                        SELECT day_of_week, start_block, end_block FROM timetable_block WHERE class_id = :id
                        """)
                .param("id", classId)
                .query((rs, n) -> new TimeRules.CourseBlock(rs.getInt(1), rs.getInt(2), rs.getInt(3)))
                .list();
        return TimeRules.freeBlocksInWeek(courses);
    }

    private void replaceBlocks(StudentPrincipal actor, List<Parsed> parsed) {
        jdbc.sql("DELETE FROM timetable_block WHERE class_id = :id").param("id", actor.classId()).update();
        for (Parsed block : parsed) {
            jdbc.sql("""
                            INSERT INTO timetable_block (class_id, day_of_week, start_block, end_block, label)
                            VALUES (:classId, :day, :start, :end, :label)
                            """)
                    .param("classId", actor.classId())
                    .param("day", block.day)
                    .param("start", block.start)
                    .param("end", block.end)
                    .param("label", block.label)
                    .update();
        }
        changed(actor);
    }

    private void changed(StudentPrincipal actor) {
        registry.append(RegistryEvent.TIMETABLE_CHANGED, actor.id(), actor.classId(), List.of(actor.id()),
                Map.of("blocks", blocks(actor.classId()).size()));
        structural.onStructuralChange(actor.classId());
    }

    private List<Block> blocks(long classId) {
        return jdbc.sql("""
                        SELECT id, day_of_week, start_block, end_block, label
                        FROM timetable_block WHERE class_id = :id
                        ORDER BY day_of_week, start_block
                        """)
                .param("id", classId)
                .query((rs, n) -> new Block(rs.getLong(1), rs.getInt(2), rs.getInt(3), rs.getInt(4), rs.getString(5)))
                .list();
    }

    private List<Parsed> parseCsv(MultipartFile file) throws Exception {
        var rows = new ArrayList<Parsed>();
        try (var reader = new BufferedReader(new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8))) {
            String header = reader.readLine();
            if (header == null || !header.toLowerCase(Locale.ROOT).startsWith("day,")) {
                throw new ApiException(ErrorCode.FORME);
            }
            String line;
            while ((line = reader.readLine()) != null) {
                if (line.isBlank()) {
                    continue;
                }
                String[] cells = line.split(",", -1);
                if (cells.length < 4) {
                    throw new ApiException(ErrorCode.FORME);
                }
                rows.add(parseRow(cells[0], cells[1], cells[2], cells[3]));
            }
        }
        return rows;
    }

    private List<Parsed> parseXlsx(MultipartFile file) throws Exception {
        var rows = new ArrayList<Parsed>();
        try (var workbook = WorkbookFactory.create(file.getInputStream())) {
            var sheet = workbook.getSheetAt(0);
            var formatter = new DataFormatter();
            boolean header = true;
            for (var row : sheet) {
                if (header) {
                    header = false;
                    continue;
                }
                if (row == null) {
                    continue;
                }
                String day = cell(formatter, row.getCell(0));
                if (day.isBlank()) {
                    continue;
                }
                rows.add(parseRow(day, cell(formatter, row.getCell(1)), cell(formatter, row.getCell(2)), cell(formatter, row.getCell(3))));
            }
        }
        return rows;
    }

    private static String cell(DataFormatter formatter, Cell cell) {
        return cell == null ? "" : formatter.formatCellValue(cell).trim();
    }

    private Parsed parseRow(String day, String start, String end, String label) {
        int dayOfWeek = dayNumber(day.trim());
        int startBlock = block(start.trim());
        int endBlock = block(end.trim());
        if (endBlock <= startBlock || label == null || label.isBlank()) {
            throw new ApiException(ErrorCode.FORME);
        }
        return new Parsed(dayOfWeek, startBlock, endBlock, label.trim());
    }

    private static int dayNumber(String day) {
        return switch (day.toUpperCase(Locale.ROOT)) {
            case "MON", "1" -> 1;
            case "TUE", "2" -> 2;
            case "WED", "3" -> 3;
            case "THU", "4" -> 4;
            case "FRI", "5" -> 5;
            case "SAT", "6" -> 6;
            case "SUN", "7" -> 7;
            default -> throw new ApiException(ErrorCode.FORME);
        };
    }

    private static String dayName(int day) {
        return switch (day) {
            case 1 -> "MON";
            case 2 -> "TUE";
            case 3 -> "WED";
            case 4 -> "THU";
            case 5 -> "FRI";
            case 6 -> "SAT";
            case 7 -> "SUN";
            default -> throw new ApiException(ErrorCode.FORME);
        };
    }

    private static int block(String hhmm) {
        if ("24:00".equals(hhmm)) {
            return 96;
        }
        var time = LocalTime.parse(hhmm);
        if (time.getSecond() != 0 || time.getMinute() % 15 != 0) {
            throw new ApiException(ErrorCode.FORME);
        }
        return time.getHour() * 4 + time.getMinute() / 15;
    }

    private static int number(Object value) {
        return Integer.parseInt(value.toString());
    }

    private record Parsed(int day, int start, int end, String label) {
    }
}
