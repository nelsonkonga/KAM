package dev.reunion.notification;

import dev.reunion.error.ApiException;
import dev.reunion.error.ErrorCode;
import dev.reunion.security.CurrentUser;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.json.JsonMapper;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
import java.util.Map;

@RestController
public class InboxController {
    private final NotificationService notifications;
    private final CurrentUser current;
    private final String webhookSecret;
    private final JsonMapper json;

    public InboxController(
            NotificationService notifications,
            CurrentUser current,
            JsonMapper json,
            @Value("${app.email.webhook-secret:}") String webhookSecret) {
        this.notifications = notifications;
        this.current = current;
        this.json = json;
        this.webhookSecret = webhookSecret;
    }

    public record SubscriptionRequest(String endpoint, String p256dh, String authKey, String device) {
    }

    public record EndpointRequest(String endpoint) {
    }

    @GetMapping("/api/inbox")
    public Object inbox() {
        return notifications.inbox(current.require());
    }

    @GetMapping("/api/inbox/unread-count")
    public Map<String, Integer> unread() {
        return Map.of("count", notifications.unread(current.require()));
    }

    public record MarkReadRequest(Boolean all) {
    }

    @PostMapping("/api/inbox/read")
    public Map<String, Object> readMany(@RequestBody(required = false) MarkReadRequest body) {
        if (body == null || !Boolean.TRUE.equals(body.all())) {
            throw new ApiException(ErrorCode.FORME);
        }
        int updated = notifications.markAllRead(current.require());
        return Map.of("status", "ok", "updated", updated);
    }

    @PostMapping("/api/inbox/read-all")
    public Map<String, Object> readAll() {
        int updated = notifications.markAllRead(current.require());
        return Map.of("status", "ok", "updated", updated);
    }

    @PostMapping("/api/inbox/{id}/read")
    public Map<String, String> read(@PathVariable long id) {
        notifications.markRead(current.require(), id);
        return Map.of("status", "ok");
    }

    @GetMapping("/api/push/config")
    public Map<String, Object> pushConfig() {
        current.require();
        return notifications.pushConfig();
    }

    @PostMapping("/api/push/subscriptions")
    public Map<String, String> subscribe(@RequestBody SubscriptionRequest request) {
        notifications.subscribe(current.require(), request.endpoint(), request.p256dh(), request.authKey(), request.device());
        return Map.of("status", "ok");
    }

    @DeleteMapping("/api/push/subscriptions")
    public Map<String, String> unsubscribe(@RequestBody EndpointRequest request) {
        notifications.unsubscribe(current.require(), request.endpoint());
        return Map.of("status", "ok");
    }

    @PostMapping("/api/webhooks/email")
    public Map<String, String> webhook(HttpServletRequest request, @RequestBody String body) {
        String signature = request.getHeader("X-Signature");
        if (!signed(body, signature)) {
            throw new ApiException(ErrorCode.SIGNATURE);
        }
        var payload = json.readTree(body);
        notifications.emailStatus(payload.get("messageId").asString(), payload.get("status").asString());
        return Map.of("status", "ok");
    }

    private boolean signed(String body, String signature) {
        if (webhookSecret == null || webhookSecret.isBlank() || signature == null) {
            return false;
        }
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(webhookSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] expected = mac.doFinal(body.getBytes(StandardCharsets.UTF_8));
            byte[] actual = HexFormat.of().parseHex(signature);
            return java.security.MessageDigest.isEqual(expected, actual);
        } catch (Exception exception) {
            return false;
        }
    }
}
