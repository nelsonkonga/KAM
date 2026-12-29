package dev.reunion.clock;

import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
@Profile("!test")
public class SystemAppClock implements AppClock {
    @Override
    public Instant now() {
        return Instant.now();
    }
}
