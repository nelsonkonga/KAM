package dev.reunion.vote;

import dev.reunion.security.CurrentUser;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
public class VoteController {
    private final VoteService votes;
    private final CurrentUser current;

    public VoteController(VoteService votes, CurrentUser current) {
        this.votes = votes;
        this.current = current;
    }

    public record LaunchRequest(String level, Long groupId, String topic, String question, List<String> options, Integer durationHours) {
    }

    public record BallotRequest(String option) {
    }

    @GetMapping("/api/votes")
    public Object list() {
        return votes.list(current.require());
    }

    @PostMapping("/api/votes")
    public Map<String, Object> launch(@RequestBody LaunchRequest request) {
        long id = votes.launch(current.require(), request.level(), request.groupId(), request.topic(),
                request.question(), request.options(), request.durationHours() == null ? 24 : request.durationHours());
        return Map.of("id", id);
    }

    @GetMapping("/api/votes/{id}")
    public Map<String, Object> detail(@PathVariable long id) {
        return votes.detail(current.require(), id);
    }

    @PostMapping("/api/votes/{id}/ballots")
    public Map<String, String> ballot(@PathVariable long id, @RequestBody BallotRequest request) {
        votes.cast(current.require(), id, request.option());
        return Map.of("status", "ok");
    }
}
