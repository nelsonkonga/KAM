package dev.reunion.attendance;

import dev.reunion.security.CurrentUser;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
public class AttendanceController {
    private final AttendanceService attendance;
    private final CurrentUser current;

    public AttendanceController(AttendanceService attendance, CurrentUser current) {
        this.attendance = attendance;
        this.current = current;
    }

    public record RecordRequest(List<AttendanceService.Entry> entries, String reason) {
    }

    @GetMapping("/api/meetings/{id}/attendance")
    public Map<String, Object> sheet(@PathVariable long id) {
        return attendance.sheet(current.require(), id);
    }

    @PutMapping("/api/meetings/{id}/attendance")
    public Map<String, Object> record(@PathVariable long id, @RequestBody RecordRequest request) {
        return attendance.record(current.require(), id, request.entries(), request.reason());
    }

    @GetMapping(value = "/api/meetings/{id}/attendance.txt", produces = "text/plain;charset=UTF-8")
    public String text(@PathVariable long id) {
        return attendance.textExport(current.require(), id);
    }

    @GetMapping("/api/meetings/{id}/attendance.pdf")
    public ResponseEntity<byte[]> pdf(@PathVariable long id) {
        byte[] body = attendance.pdfExport(current.require(), id);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=attendance.pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(body);
    }
}
