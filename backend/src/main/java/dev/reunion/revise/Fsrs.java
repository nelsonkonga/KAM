package dev.reunion.revise;

import java.time.Duration;
import java.time.Instant;

public final class Fsrs {
    static final double[] W = {0.4, 0.6, 2.4, 5.8, 4.93, 0.94, 0.86, 0.01, 1.49, 0.14, 0.94, 2.18, 0.05, 0.34, 1.26, 0.29, 2.61};

    private Fsrs() {
    }

    public record Card(double difficulty, double stability, int reps, int lapses, Instant due, Instant last) {
    }

    public static int gradeOf(String result) {
        return switch (result) {
            case "again", "incorrect" -> 1;
            case "hard" -> 2;
            case "easy" -> 4;
            default -> 3;
        };
    }

    public static Card review(Card previous, int grade, Instant now, double retention) {
        int g = Math.min(4, Math.max(1, grade));
        double prevS = previous == null ? 0 : previous.stability();
        double prevD = previous == null ? 5 : previous.difficulty();
        int reps = previous == null ? 0 : previous.reps();
        int lapses = previous == null ? 0 : previous.lapses();
        double difficulty;
        double stability;
        int nextReps;
        int nextLapses = lapses;
        if (reps == 0 || prevS <= 0) {
            difficulty = initDifficulty(g);
            stability = initStability(g);
            nextReps = g == 1 ? 0 : 1;
            if (g == 1) nextLapses = lapses + 1;
        } else {
            Instant last = previous.last() == null ? now : previous.last();
            double elapsed = Math.max(0, Duration.between(last, now).toMillis() / 86_400_000.0);
            double retr = retrievability(elapsed, prevS);
            difficulty = nextDifficulty(prevD, g);
            if (g == 1) {
                stability = Math.min(prevS, nextForgetStability(difficulty, prevS, retr));
                nextReps = 0;
                nextLapses = lapses + 1;
            } else {
                stability = nextRecallStability(difficulty, prevS, retr, g);
                nextReps = reps + 1;
            }
        }
        Instant due = now.plusMillis(Math.round(intervalDays(stability, retention) * 86_400_000L));
        return new Card(difficulty, stability, nextReps, nextLapses, due, now);
    }

    private static double initStability(int grade) {
        return Math.max(W[grade - 1], 0.1);
    }

    private static double initDifficulty(int grade) {
        return clamp(W[4] - Math.exp(W[5] * (grade - 1)) + 1, 1, 10);
    }

    private static double retrievability(double elapsedDays, double stability) {
        return Math.pow(1 + elapsedDays / (9 * Math.max(stability, 0.1)), -1);
    }

    private static double nextDifficulty(double difficulty, int grade) {
        double next = difficulty - W[6] * (grade - 3);
        return clamp(W[7] * initDifficulty(3) + (1 - W[7]) * next, 1, 10);
    }

    private static double nextRecallStability(double d, double s, double r, int g) {
        double hard = g == 2 ? W[15] : 1;
        double easy = g == 4 ? W[16] : 1;
        return s * (1 + Math.exp(W[8]) * (11 - d) * Math.pow(s, -W[9]) * (Math.exp(W[10] * (1 - r)) - 1) * hard * easy);
    }

    private static double nextForgetStability(double d, double s, double r) {
        return W[11] * Math.pow(d, -W[12]) * (Math.pow(s + 1, W[13]) - 1) * Math.exp((1 - r) * W[14]);
    }

    private static double intervalDays(double stability, double retention) {
        double r = clamp(retention, 0.7, 0.99);
        return Math.max(1.0 / 1440.0, stability * 9 * (1 / r - 1));
    }

    private static double clamp(double value, double min, double max) {
        return Math.min(max, Math.max(min, value));
    }
}
