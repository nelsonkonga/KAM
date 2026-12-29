package dev.reunion.clock;

import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
@Profile("test")
public class MutableClock implements AppClock {
    private volatile Instant current = Instant.now();

    @Override
    public Instant now() {
        return current;
    }

    public void set(Instant instant) {
        this.current = instant;
    }
}
