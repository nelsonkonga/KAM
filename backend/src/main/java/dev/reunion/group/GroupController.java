package dev.reunion.group;

import dev.reunion.security.CurrentUser;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
public class GroupController {
    private final GroupService groups;
    private final CurrentUser current;

    public GroupController(GroupService groups, CurrentUser current) {
        this.groups = groups;
        this.current = current;
    }

    public record ProposeRequest(String name, List<Long> memberIds, Integer typicalDurationBlocks) {
    }

    public record StudentRequest(Long studentId) {
    }

    public record ReasonRequest(String reason) {
    }

    public record DepartRequest(Instant effectiveAt) {
    }

    public record ChangeRequest(Long fromGroupId, Long toGroupId) {
    }

    @GetMapping("/api/groups")
    public Object list() {
        return groups.list(current.require());
    }

    @PostMapping("/api/groups")
    public Map<String, Object> propose(@RequestBody ProposeRequest request) {
        long id = groups.propose(current.require(), request.name(), request.memberIds(), request.typicalDurationBlocks());
        return Map.of("id", id);
    }

    @GetMapping("/api/groups/{id}")
    public Map<String, Object> detail(@PathVariable long id) {
        return groups.detail(current.require(), id);
    }

    @PostMapping("/api/groups/{id}/validate")
    public Map<String, String> validate(@PathVariable long id) {
        groups.validate(current.require(), id);
        return Map.of("status", "ok");
    }

    @PostMapping("/api/groups/{id}/refuse")
    public Map<String, String> refuse(@PathVariable long id) {
        groups.refuse(current.require(), id);
        return Map.of("status", "ok");
    }

    @PostMapping("/api/groups/{id}/deputies")
    public Map<String, String> deputy(@PathVariable long id, @RequestBody StudentRequest request) {
        groups.addDeputy(current.require(), id, request.studentId());
        return Map.of("status", "ok");
    }

    @DeleteMapping("/api/groups/{id}/deputies/{studentId}")
    public Map<String, String> undeputy(@PathVariable long id, @PathVariable long studentId) {
        groups.removeDeputy(current.require(), id, studentId);
        return Map.of("status", "ok");
    }

    @PutMapping("/api/groups/{id}/attendance-taker")
    public Map<String, String> taker(@PathVariable long id, @RequestBody StudentRequest request) {
        groups.setAttendanceTaker(current.require(), id, request.studentId());
        return Map.of("status", "ok");
    }

    @PostMapping("/api/groups/{id}/successor")
    public Map<String, String> successor(@PathVariable long id, @RequestBody StudentRequest request) {
        groups.designateSuccessor(current.require(), id, request.studentId());
        return Map.of("status", "ok");
    }

    @PostMapping("/api/groups/{id}/chief-unreachable")
    public Map<String, String> unreachable(@PathVariable long id) {
        groups.noteUnreachableChief(current.require(), id);
        return Map.of("status", "ok");
    }

    @PostMapping("/api/groups/{id}/members/{studentId}/remove")
    public Map<String, String> remove(@PathVariable long id, @PathVariable long studentId, @RequestBody ReasonRequest request) {
        groups.removeMember(current.require(), id, studentId, request.reason());
        return Map.of("status", "ok");
    }

    @PostMapping("/api/students/{id}/depart")
    public Map<String, String> depart(@PathVariable long id, @RequestBody DepartRequest request) {
        groups.departStudent(current.require(), id, request.effectiveAt());
        return Map.of("status", "ok");
    }

    @GetMapping("/api/group-changes")
    public Object changes() {
        return groups.listChanges(current.require());
    }

    @PostMapping("/api/group-changes")
    public Map<String, Object> requestChange(@RequestBody ChangeRequest request) {
        long id = groups.requestChange(current.require(), request.fromGroupId(), request.toGroupId());
        return Map.of("id", id);
    }

    @GetMapping("/api/group-changes/{id}")
    public Map<String, Object> change(@PathVariable long id) {
        return groups.changeDetail(current.require(), id);
    }

    @PostMapping("/api/group-changes/{id}/agree-departure")
    public Map<String, String> agreeDeparture(@PathVariable long id) {
        groups.agreeDeparture(current.require(), id);
        return Map.of("status", "ok");
    }

    @PostMapping("/api/group-changes/{id}/agree-arrival")
    public Map<String, String> agreeArrival(@PathVariable long id) {
        groups.agreeArrival(current.require(), id);
        return Map.of("status", "ok");
    }

    @PostMapping("/api/group-changes/{id}/confirm")
    public Map<String, String> confirm(@PathVariable long id) {
        groups.confirmChange(current.require(), id);
        return Map.of("status", "ok");
    }
}
