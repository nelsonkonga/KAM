package dev.reunion.web;

import dev.reunion.clock.MutableClock;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;

@RestController
@Profile("test")
@ConditionalOnProperty(name = "app.test-clock", havingValue = "true")
public class TestClockController {
    private final MutableClock clock;

    public TestClockController(MutableClock clock) {
        this.clock = clock;
    }

    @PostMapping("/api/test/clock")
    public Map<String, String> set(@RequestBody Map<String, String> body) {
        clock.set(Instant.parse(body.get("instant")));
        return Map.of("now", clock.now().toString());
    }
}
