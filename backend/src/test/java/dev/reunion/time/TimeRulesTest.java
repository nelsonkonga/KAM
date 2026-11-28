package dev.reunion.time;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.ZoneId;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class TimeRulesTest {
    @Test
    void adjacentMeetingsDoNotOverlap() {
        Instant start = Instant.parse("2026-12-08T08:00:00Z");
        Instant middle = Instant.parse("2026-12-08T09:00:00Z");
        Instant end = Instant.parse("2026-12-08T10:00:00Z");
        assertFalse(TimeRules.overlaps(start, middle, middle, end));
        assertTrue(TimeRules.overlaps(start, end, middle, end));
    }

    @Test
    void alignmentUsesTheClassZone() {
        ZoneId paris = ZoneId.of("Europe/Paris");
        assertTrue(TimeRules.aligned(Instant.parse("2026-12-08T08:00:00Z"), paris));
        assertFalse(TimeRules.aligned(Instant.parse("2026-12-08T08:07:00Z"), paris));
    }

    @Test
    void freeBlocksSubtractCourses() {
        assertEquals(TimeRules.BLOCKS_PER_WEEK, TimeRules.freeBlocksInWeek(List.of()));
        var course = new TimeRules.CourseBlock(1, 36, 48);
        assertEquals(TimeRules.BLOCKS_PER_WEEK - 12, TimeRules.freeBlocksInWeek(List.of(course)));
        assertTrue(TimeRules.courseCovers(1, 36, List.of(course)));
        assertFalse(TimeRules.courseCovers(1, 48, List.of(course)));
    }

    @Test
    void weekStartsOnMondayInTheClassZone() {
        var start = TimeRules.weekStart(Instant.parse("2026-12-09T22:30:00Z"), ZoneId.of("Europe/Paris"));
        assertEquals(Instant.parse("2026-12-06T23:00:00Z"), start.toInstant());
    }
}
