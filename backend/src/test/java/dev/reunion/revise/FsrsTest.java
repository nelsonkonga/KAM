package dev.reunion.revise;

import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.junit.jupiter.api.Assertions.assertTrue;

class FsrsTest {
    @Test
    void easyIsDueLaterThanAgain() {
        Instant now = Instant.parse("2026-12-15T10:00:00Z");
        var again = Fsrs.review(null, 1, now, 0.9);
        var easy = Fsrs.review(null, 4, now, 0.9);
        assertTrue(easy.due().isAfter(again.due()));
    }
}
