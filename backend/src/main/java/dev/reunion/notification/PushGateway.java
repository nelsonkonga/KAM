package dev.reunion.notification;

public interface PushGateway {
    String publicKey();

    void send(String endpoint, String p256dh, String auth, String payload);
}
