package dev.reunion.meeting;

import dev.reunion.clock.AppClock;
import dev.reunion.security.CurrentUser;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
public class MeetingController {
    private final MeetingService meetings;
    private final CurrentUser current;
    private final AppClock clock;

    public MeetingController(MeetingService meetings, CurrentUser current, AppClock clock) {
        this.meetings = meetings;
        this.current = current;
        this.clock = clock;
    }

    public record MeetingRequest(
            Long groupId,
            List<Long> participantIds,
            Instant startsAt,
            Instant endsAt,
            String title,
            String description,
            String meetingType,
            String location,
            Boolean urgent,
            String urgencyReason,
            Boolean intermediateReminder,
            Boolean finalReminder,
            Integer durationBlocks,
            String reason,
            Long exceptMeetingId
    ) {
    }

    public record CancelRequest(String reason) {
    }

    public record ParticipantRequest(Long studentId, String reason) {
    }

    @PostMapping("/api/meetings/free-slots")
    public Map<String, Object> freeSlots(@RequestBody MeetingRequest request) {
        int blocks = request.durationBlocks() == null ? 4 : request.durationBlocks();
        Instant start = clock.now();
        var draft = draft(request, start, start.plus(Duration.ofMinutes(15L * blocks)));
        return Map.of("freeSlots", meetings.freeSlots(current.require(), draft, request.exceptMeetingId()));
    }

    @GetMapping("/api/groups/{groupId}/emergency")
    public Map<String, Object> emergency(@PathVariable long groupId) {
        return meetings.emergencyStatus(current.require(), groupId);
    }

    @PostMapping("/api/meetings")
    public Map<String, Object> announce(@RequestBody MeetingRequest request) {
        return meetings.announce(current.require(), draft(request, request.startsAt(), request.endsAt()));
    }

    @GetMapping("/api/meetings/{id}")
    public Map<String, Object> detail(@PathVariable long id) {
        return meetings.detail(current.require(), id);
    }

    @PostMapping("/api/meetings/{id}/cancel")
    public Map<String, String> cancel(@PathVariable long id, @RequestBody CancelRequest request) {
        meetings.cancel(current.require(), id, request.reason());
        return Map.of("status", "ok");
    }

    @PostMapping("/api/meetings/{id}/move")
    public Map<String, Object> move(@PathVariable long id, @RequestBody MeetingRequest request) {
        return meetings.move(current.require(), id, draft(request, request.startsAt(), request.endsAt()), request.reason());
    }

    @PostMapping("/api/meetings/{id}/participants")
    public Map<String, String> add(@PathVariable long id, @RequestBody ParticipantRequest request) {
        meetings.addParticipant(current.require(), id, request.studentId());
        return Map.of("status", "ok");
    }

    @PostMapping("/api/meetings/{id}/participants/{studentId}/remove")
    public Map<String, String> remove(@PathVariable long id, @PathVariable long studentId, @RequestBody CancelRequest request) {
        meetings.removeParticipant(current.require(), id, studentId, request.reason());
        return Map.of("status", "ok");
    }

    @GetMapping("/api/busy-slots")
    public Object busy(@RequestParam Instant from, @RequestParam Instant to) {
        return meetings.busy(current.require(), from, to);
    }

    @GetMapping("/api/agenda")
    public Map<String, Object> agenda(@RequestParam Instant from, @RequestParam Instant to) {
        return meetings.agenda(current.require(), from, to);
    }

    private static MeetingService.Draft draft(MeetingRequest request, Instant start, Instant end) {
        return new MeetingService.Draft(
                request.groupId() == null ? 0 : request.groupId(),
                request.participantIds(),
                start,
                end,
                request.title(),
                request.description(),
                request.meetingType(),
                request.location(),
                Boolean.TRUE.equals(request.urgent()),
                request.urgencyReason(),
                request.intermediateReminder() == null || request.intermediateReminder(),
                request.finalReminder() == null || request.finalReminder());
    }
}
