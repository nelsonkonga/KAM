package dev.reunion.auth;

import dev.reunion.clock.AppClock;
import dev.reunion.error.ApiException;
import dev.reunion.error.ErrorCode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class LoginRateLimiter {
    private final int maxFailures;
    private final Duration window;
    private final AppClock clock;
    private final ConcurrentHashMap<String, Deque<Instant>> failures = new ConcurrentHashMap<>();

    public LoginRateLimiter(
            AppClock clock,
            @Value("${app.security.login-max-failures:5}") int maxFailures,
            @Value("${app.security.login-window-minutes:15}") int windowMinutes) {
        this.clock = clock;
        this.maxFailures = maxFailures;
        this.window = Duration.ofMinutes(windowMinutes);
    }

    public void check(String email) {
        var deque = bucket(email);
        synchronized (deque) {
            prune(deque);
            if (deque.size() >= maxFailures) {
                throw new ApiException(ErrorCode.RATE_LIMITED);
            }
        }
    }

    public void fail(String email) {
        var deque = bucket(email);
        synchronized (deque) {
            prune(deque);
            deque.addLast(clock.now());
        }
    }

    public void succeed(String email) {
        failures.remove(email.toLowerCase());
    }

    private Deque<Instant> bucket(String email) {
        return failures.computeIfAbsent(email.toLowerCase(), key -> new ArrayDeque<>());
    }

    private void prune(Deque<Instant> deque) {
        Instant cutoff = clock.now().minus(window);
        while (!deque.isEmpty() && deque.peekFirst().isBefore(cutoff)) {
            deque.removeFirst();
        }
    }
}
