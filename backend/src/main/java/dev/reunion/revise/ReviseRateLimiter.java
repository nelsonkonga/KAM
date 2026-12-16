package dev.reunion.revise;

import dev.reunion.clock.AppClock;
import dev.reunion.error.ApiException;
import dev.reunion.error.ErrorCode;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class ReviseRateLimiter {
    private final AppClock clock;
    private final ConcurrentHashMap<String, Deque<Instant>> hits = new ConcurrentHashMap<>();

    public ReviseRateLimiter(AppClock clock) {
        this.clock = clock;
    }

    public void check(String key, int max, Duration window) {
        var deque = hits.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (deque) {
            Instant cutoff = clock.now().minus(window);
            while (!deque.isEmpty() && deque.peekFirst().isBefore(cutoff)) {
                deque.removeFirst();
            }
            if (deque.size() >= max) {
                throw new ApiException(ErrorCode.RATE_LIMITED);
            }
            deque.addLast(clock.now());
        }
    }
}
