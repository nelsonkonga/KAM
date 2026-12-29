package dev.reunion.notification;

import nl.martijndwars.webpush.Notification;
import nl.martijndwars.webpush.PushService;
import nl.martijndwars.webpush.Subscription;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class WebPushGateway implements PushGateway {
    private final String publicKey;
    private final String privateKey;
    private final String subject;

    public WebPushGateway(
            @Value("${app.vapid.public-key:}") String publicKey,
            @Value("${app.vapid.private-key:}") String privateKey,
            @Value("${app.vapid.subject:mailto:kam@localhost}") String subject) {
        this.publicKey = publicKey;
        this.privateKey = privateKey;
        this.subject = subject;
    }

    @Override
    public String publicKey() {
        return publicKey;
    }

    @Override
    public void send(String endpoint, String p256dh, String auth, String payload) {
        if (publicKey == null || publicKey.isBlank() || privateKey == null || privateKey.isBlank()) {
            throw new IllegalStateException("push_not_configured");
        }
        try {
            var service = new PushService(publicKey, privateKey, subject);
            var subscription = new Subscription(endpoint, new Subscription.Keys(p256dh, auth));
            var response = service.send(new Notification(subscription, payload));
            int status = response.getStatusLine().getStatusCode();
            if (status == 404 || status == 410) {
                throw new NotificationService.ExpiredSubscription(endpoint);
            }
            if (status >= 400) {
                throw new IllegalStateException("push_status_" + status);
            }
        } catch (NotificationService.ExpiredSubscription exception) {
            throw exception;
        } catch (RuntimeException exception) {
            throw exception;
        } catch (Exception exception) {
            throw new IllegalStateException(exception);
        }
    }
}
