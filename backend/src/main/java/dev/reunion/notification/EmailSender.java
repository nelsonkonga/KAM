package dev.reunion.notification;

public interface EmailSender {
    void send(String to, String subject, String body);

    default boolean probe() {
        return true;
    }

    default boolean configured() {
        return true;
    }
}
