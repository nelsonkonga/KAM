package dev.reunion.revise;

import dev.reunion.security.CurrentUser;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.time.Duration;
import java.util.Map;

@RestController
public class ReviseController {
    private final ReviseService revise;
    private final CurrentUser current;

    public ReviseController(ReviseService revise, CurrentUser current) {
        this.revise = revise;
        this.current = current;
    }

    @GetMapping("/api/revise/subjects")
    public Object list() {
        var actor = current.require();
        revise.ensureBuiltin(actor);
        return revise.list(actor);
    }

    @GetMapping("/api/revise/subjects/{id}")
    public Object one(@PathVariable long id) {
        return revise.published(current.require(), id);
    }

    @PostMapping("/api/revise/subjects/import")
    public Object importPack(@RequestParam("file") MultipartFile file) {
        return revise.importPack(current.require(), file);
    }

    @PostMapping("/api/revise/subjects/{id}/publish")
    public Object publish(@PathVariable long id, @RequestBody(required = false) Map<String, Object> body) {
        String notes = body == null ? "" : String.valueOf(body.getOrDefault("notes", ""));
        return revise.publish(current.require(), id, notes);
    }

    @PostMapping("/api/revise/subjects/{id}/restore")
    public Object restore(@PathVariable long id, @RequestBody Map<String, Object> body) {
        long versionId = ((Number) body.get("versionId")).longValue();
        return revise.restore(current.require(), id, versionId);
    }

    @DeleteMapping("/api/revise/subjects/{id}")
    public Object archive(@PathVariable long id) {
        return revise.archive(current.require(), id);
    }

    @GetMapping("/api/revise/subjects/{id}/versions")
    public Object versions(@PathVariable long id) {
        return revise.versions(current.require(), id);
    }

    @GetMapping("/api/revise/subjects/{id}/export")
    public ResponseEntity<byte[]> exportZip(@PathVariable long id) {
        byte[] zip = revise.exportZip(current.require(), id);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"subject.kam.zip\"")
                .contentType(MediaType.parseMediaType("application/zip"))
                .body(zip);
    }

    @GetMapping("/api/revise/subjects/{id}/media/{filename}")
    public ResponseEntity<byte[]> media(@PathVariable long id, @PathVariable String filename) {
        var file = revise.media(current.require(), id, filename);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(file.mime()))
                .header("X-Content-Type-Options", "nosniff")
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline")
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePrivate())
                .body(file.bytes());
    }

    @PostMapping("/api/revise/sync")
    public Object sync(@RequestBody Map<String, Object> body) {
        return revise.sync(current.require(), body);
    }

    @PostMapping("/api/revise/exams")
    public Object saveExam(@RequestBody Map<String, Object> body) {
        return revise.saveExam(current.require(), body);
    }

    @GetMapping("/api/revise/exams")
    public Object exams(@RequestParam long subjectId) {
        return revise.exams(current.require(), subjectId);
    }

    @GetMapping("/api/revise/settings")
    public Object settings(@RequestParam long subjectId) {
        return revise.settings(current.require(), subjectId);
    }

    @PutMapping("/api/revise/settings")
    public Object saveSettings(@RequestParam long subjectId, @RequestBody Map<String, Object> body) {
        return revise.saveSettings(current.require(), subjectId, body);
    }

    @PostMapping("/api/revise/reset")
    public Object reset(@RequestBody Map<String, Object> body) {
        return revise.resetProgress(current.require(), ((Number) body.get("subjectId")).longValue());
    }

    @PostMapping("/api/revise/reports")
    public Object report(@RequestBody Map<String, Object> body) {
        return revise.report(current.require(), body);
    }

    @GetMapping("/api/revise/reports")
    public Object reports(@RequestParam long subjectId) {
        return revise.reports(current.require(), subjectId);
    }

    @PostMapping("/api/revise/subjects/{id}/managers")
    public Object grant(@PathVariable long id, @RequestBody Map<String, Object> body) {
        return revise.grantManager(current.require(), id, ((Number) body.get("studentId")).longValue());
    }

    @DeleteMapping("/api/revise/subjects/{id}/managers/{studentId}")
    public Object revoke(@PathVariable long id, @PathVariable long studentId) {
        return revise.revokeManager(current.require(), id, studentId);
    }

    @GetMapping("/api/revise/me")
    public Object me() {
        return revise.myData(current.require());
    }

    @PostMapping("/api/revise/reports/{id}/resolve")
    public Object resolve(@PathVariable long id) {
        return revise.resolveReport(current.require(), id);
    }

    @GetMapping("/api/revise/subjects/{id}/stats")
    public Object stats(@PathVariable long id) {
        return revise.stats(current.require(), id);
    }

    @GetMapping("/api/revise/progress")
    public Object progress(@RequestParam long subjectId) {
        return revise.progress(current.require(), subjectId);
    }
}
