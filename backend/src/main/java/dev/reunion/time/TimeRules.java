package dev.reunion.time;

import java.time.DayOfWeek;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.List;

public final class TimeRules {
    public static final int BLOCK_MINUTES = 15;
    public static final int BLOCKS_PER_DAY = 96;
    public static final int BLOCKS_PER_WEEK = 7 * BLOCKS_PER_DAY;

    private TimeRules() {
    }

    public static boolean overlaps(Instant startA, Instant endA, Instant startB, Instant endB) {
        return startA.isBefore(endB) && startB.isBefore(endA);
    }

    public static boolean aligned(Instant instant, ZoneId zone) {
        var local = instant.atZone(zone);
        return local.getSecond() == 0 && local.getNano() == 0 && local.getMinute() % BLOCK_MINUTES == 0;
    }

    public static ZonedDateTime alignUp(ZonedDateTime value) {
        var local = value.withNano(0);
        int remainder = local.getSecond();
        local = local.minusSeconds(remainder);
        int minuteRemainder = local.getMinute() % BLOCK_MINUTES;
        if (minuteRemainder == 0 && value.getSecond() == 0 && value.getNano() == 0) {
            return local;
        }
        return local.plusMinutes(BLOCK_MINUTES - minuteRemainder).withSecond(0).withNano(0);
    }

    public static ZonedDateTime weekStart(Instant instant, ZoneId zone) {
        LocalDate monday = instant.atZone(zone).toLocalDate()
                .with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        return monday.atStartOfDay(zone);
    }

    public static boolean courseCovers(int dayOfWeek, int block, List<CourseBlock> courses) {
        for (CourseBlock course : courses) {
            if (course.dayOfWeek() == dayOfWeek && block >= course.startBlock() && block < course.endBlock()) {
                return true;
            }
        }
        return false;
    }

    public static boolean rangeHitsCourse(Instant start, Instant end, ZoneId zone, List<CourseBlock> courses) {
        var cursor = start.atZone(zone);
        var stop = end.atZone(zone);
        while (cursor.isBefore(stop)) {
            int block = cursor.getHour() * 4 + cursor.getMinute() / BLOCK_MINUTES;
            if (courseCovers(cursor.getDayOfWeek().getValue(), block, courses)) {
                return true;
            }
            cursor = cursor.plusMinutes(BLOCK_MINUTES);
        }
        return false;
    }

    public static int freeBlocksInWeek(List<CourseBlock> courses) {
        boolean[] taken = new boolean[BLOCKS_PER_WEEK];
        for (CourseBlock course : courses) {
            int dayOffset = (course.dayOfWeek() - 1) * BLOCKS_PER_DAY;
            for (int block = course.startBlock(); block < course.endBlock(); block++) {
                taken[dayOffset + block] = true;
            }
        }
        int free = 0;
        for (boolean busy : taken) {
            if (!busy) {
                free++;
            }
        }
        return free;
    }

    public record CourseBlock(int dayOfWeek, int startBlock, int endBlock) {
    }

    public record Interval(Instant start, Instant end) {
    }

    public static List<Interval> freeSlots(
            ZoneId zone,
            Instant now,
            int delayBlocks,
            boolean urgent,
            int durationBlocks,
            List<CourseBlock> courses,
            List<Interval> busy,
            int horizonDays) {
        if (durationBlocks < 1) {
            return List.of();
        }
        Instant earliest = urgent ? now : now.plus(Duration.ofMinutes((long) BLOCK_MINUTES * delayBlocks));
        ZonedDateTime cursor = alignUp(earliest.atZone(zone));
        if (cursor.toInstant().isBefore(earliest)) {
            cursor = cursor.plusMinutes(BLOCK_MINUTES);
        }
        ZonedDateTime horizon = now.atZone(zone).plusDays(horizonDays);
        var slots = new ArrayList<Interval>();
        while (!cursor.plusMinutes((long) BLOCK_MINUTES * durationBlocks).isAfter(horizon.plusMinutes(BLOCK_MINUTES))) {
            if (cursor.toInstant().isBefore(earliest)) {
                cursor = cursor.plusMinutes(BLOCK_MINUTES);
                continue;
            }
            if (!cursor.isBefore(horizon)) {
                break;
            }
            if (fits(cursor, durationBlocks, courses, busy)) {
                var end = cursor.plusMinutes((long) BLOCK_MINUTES * durationBlocks);
                slots.add(new Interval(cursor.toInstant(), end.toInstant()));
            }
            cursor = cursor.plusMinutes(BLOCK_MINUTES);
        }
        return slots;
    }

    private static boolean fits(ZonedDateTime start, int durationBlocks, List<CourseBlock> courses, List<Interval> busy) {
        var cursor = start;
        for (int i = 0; i < durationBlocks; i++) {
            int block = cursor.getHour() * 4 + cursor.getMinute() / BLOCK_MINUTES;
            if (courseCovers(cursor.getDayOfWeek().getValue(), block, courses)) {
                return false;
            }
            Instant blockStart = cursor.toInstant();
            Instant blockEnd = cursor.plusMinutes(BLOCK_MINUTES).toInstant();
            for (Interval interval : busy) {
                if (overlaps(blockStart, blockEnd, interval.start(), interval.end())) {
                    return false;
                }
            }
            cursor = cursor.plusMinutes(BLOCK_MINUTES);
        }
        return true;
    }
}
