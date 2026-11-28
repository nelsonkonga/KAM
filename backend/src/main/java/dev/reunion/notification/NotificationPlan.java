package dev.reunion.notification;

import java.time.Duration;
import java.time.Instant;

public final class NotificationPlan {
    private NotificationPlan() {
    }

    public record Plan(Instant announcement, Instant intermediate, Instant fin) {
    }

    public static Plan plan(
            Instant now,
            Instant start,
            Duration minimumDelay,
            Duration finalReminder,
            boolean urgent,
            boolean intermediateEnabled,
            boolean finalEnabled) {
        Instant finalAt = start.minus(finalReminder);
        boolean shortNotice = Duration.between(now, start).compareTo(Duration.ofHours(24)) < 0;
        boolean shortDelay = minimumDelay.compareTo(Duration.ofHours(24)) < 0;
        Instant middle = (shortNotice || shortDelay)
                ? now.plus(Duration.between(now, start).dividedBy(2))
                : start.minus(Duration.ofHours(24));
        Instant intermediate = null;
        if (!urgent && intermediateEnabled && now.isBefore(middle) && middle.isBefore(finalAt)) {
            intermediate = middle;
        }
        Instant fin = null;
        if (finalEnabled && finalAt.isAfter(now)) {
            fin = finalAt;
        }
        return new Plan(now, intermediate, fin);
    }
}
