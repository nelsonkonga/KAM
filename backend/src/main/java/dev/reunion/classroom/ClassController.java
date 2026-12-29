package dev.reunion.classroom;

import dev.reunion.security.CurrentUser;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
public class ClassController {
    private final ClassService classes;
    private final CurrentUser current;

    public ClassController(ClassService classes, CurrentUser current) {
        this.classes = classes;
        this.current = current;
    }

    public record BlockRequest(Integer dayOfWeek, String start, String end, String label) {
    }

    @GetMapping("/api/class")
    public Map<String, Object> describe() {
        return classes.describe(current.require());
    }

    @GetMapping("/api/class/parameters")
    public Map<String, Object> parameters() {
        return classes.parameters(current.require());
    }

    @PostMapping("/api/class/invite")
    public Map<String, Object> rotateInvite() {
        return classes.rotateInvite(current.require());
    }

    @PatchMapping("/api/class/parameters")
    public Map<String, Object> updateParameters(@RequestBody Map<String, Object> body) {
        var actor = current.require();
        classes.updateParameters(actor, body);
        return classes.parameters(actor);
    }

    @GetMapping("/api/class/timetable")
    public Object timetable() {
        return classes.timetable(current.require());
    }

    @PostMapping("/api/class/timetable/import")
    public Object importTimetable(@RequestParam("file") MultipartFile file) {
        var actor = current.require();
        classes.importTimetable(actor, file);
        return classes.timetable(actor);
    }

    @PostMapping("/api/class/timetable/blocks")
    public ClassService.Block addBlock(@RequestBody BlockRequest request) {
        return classes.addBlock(current.require(), request.dayOfWeek(), request.start(), request.end(), request.label());
    }

    @DeleteMapping("/api/class/timetable/blocks/{id}")
    public Map<String, String> deleteBlock(@PathVariable long id) {
        classes.deleteBlock(current.require(), id);
        return Map.of("status", "ok");
    }

    @GetMapping("/api/class/students")
    public Object students() {
        return classes.students(current.require());
    }

    @PostMapping("/api/class/archive")
    public Map<String, String> archive() {
        classes.archive(current.require());
        return Map.of("status", "ok");
    }
}
