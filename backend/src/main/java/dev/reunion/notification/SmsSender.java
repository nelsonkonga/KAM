package dev.reunion.notification;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

@Component
public class SmsSender {
    private final String url;
    private final String token;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(2)).build();

    public SmsSender(
            @Value("${app.sms.url:}") String url,
            @Value("${app.sms.token:}") String token) {
        this.url = url == null ? "" : url.trim();
        this.token = token == null ? "" : token.trim();
    }

    public boolean configured() {
        return !url.isBlank() && !token.isBlank();
    }

    public boolean probe() {
        if (!configured()) return false;
        try {
            var request = HttpRequest.newBuilder(URI.create(url))
                    .timeout(Duration.ofSeconds(2))
                    .header("Authorization", "Bearer " + token)
                    .GET()
                    .build();
            var response = http.send(request, HttpResponse.BodyHandlers.discarding());
            return response.statusCode() < 500;
        } catch (Exception exception) {
            return false;
        }
    }
}
