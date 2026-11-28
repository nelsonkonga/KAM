package dev.reunion.notification;

import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class NotificationPlanTest {
    @Test
    void distantMeetingIsRemindedOneDayBeforeAndOneHourBefore() {
        Instant now = Instant.parse("2026-12-07T08:00:00Z");
        Instant start = now.plus(Duration.ofHours(48));
        var plan = NotificationPlan.plan(now, start, Duration.ofHours(24), Duration.ofHours(1), false, true, true);
        assertEquals(now, plan.announcement());
        assertEquals(start.minus(Duration.ofHours(24)), plan.intermediate());
        assertEquals(start.minus(Duration.ofHours(1)), plan.fin());
    }

    @Test
    void shortMeetingUsesTheMidpointAndDropsAFinalReminderAlreadyDue() {
        Instant now = Instant.parse("2026-12-07T08:00:00Z");
        Instant start = now.plus(Duration.ofHours(10));
        var plan = NotificationPlan.plan(now, start, Duration.ofHours(2), Duration.ofHours(1), false, true, true);
        assertEquals(now.plus(Duration.ofHours(5)), plan.intermediate());
        assertEquals(start.minus(Duration.ofHours(1)), plan.fin());

        var tooLate = NotificationPlan.plan(now, now.plus(Duration.ofMinutes(30)), Duration.ofHours(0), Duration.ofHours(1), true, true, true);
        assertNull(tooLate.intermediate());
        assertNull(tooLate.fin());
    }

    @Test
    void urgentMeetingsHaveNoIntermediateReminder() {
        Instant now = Instant.parse("2026-12-07T08:00:00Z");
        Instant start = now.plus(Duration.ofHours(48));
        var plan = NotificationPlan.plan(now, start, Duration.ofHours(24), Duration.ofHours(1), true, true, true);
        assertNull(plan.intermediate());
        assertEquals(start.minus(Duration.ofHours(1)), plan.fin());
    }
}
