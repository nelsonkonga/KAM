package dev.reunion.auth;

import dev.reunion.notification.EmailSender;
import dev.reunion.notification.SmsSender;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;

@Component
public class ChannelHealth {
    private final EmailSender email;
    private final SmsSender sms;
    private final AtomicReference<Snapshot> cache = new AtomicReference<>();

    public ChannelHealth(EmailSender email, SmsSender sms) {
        this.email = email;
        this.sms = sms;
    }

    public Map<String, Object> snapshot() {
        Snapshot cached = cache.get();
        Instant now = Instant.now();
        if (cached != null && cached.at.plusSeconds(20).isAfter(now)) {
            return cached.body;
        }
        boolean mailConfigured = email.configured();
        boolean mailOk = mailConfigured && email.probe();
        boolean smsOk = sms.probe();
        Map<String, Object> body = Map.of(
                "checkedAt", now.toString(),
                "email", Map.of(
                        "available", mailOk,
                        "configured", mailConfigured),
                "sms", Map.of(
                        "available", smsOk,
                        "configured", sms.configured()));
        cache.set(new Snapshot(now, body));
        return body;
    }

    public boolean emailAvailable() {
        Object email = snapshot().get("email");
        if (email instanceof Map<?, ?> map) {
            return Boolean.TRUE.equals(map.get("available"));
        }
        return false;
    }

    private record Snapshot(Instant at, Map<String, Object> body) {
    }
}
