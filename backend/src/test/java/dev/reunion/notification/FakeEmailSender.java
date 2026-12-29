package dev.reunion.notification;

import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicBoolean;

@Component
@Profile("test")
public class FakeEmailSender implements EmailSender {
    private final List<CapturedEmail> sent = new CopyOnWriteArrayList<>();
    private final AtomicBoolean fail = new AtomicBoolean();

    public void fail(boolean value) {
        fail.set(value);
    }

    public List<CapturedEmail> sent() {
        return List.copyOf(sent);
    }

    public void clear() {
        sent.clear();
    }

    @Override
    public void send(String to, String subject, String body) {
        if (fail.get()) {
            throw new IllegalStateException("email_down");
        }
        sent.add(new CapturedEmail(to, subject, body));
    }

    @Override
    public boolean probe() {
        return !fail.get();
    }
}
