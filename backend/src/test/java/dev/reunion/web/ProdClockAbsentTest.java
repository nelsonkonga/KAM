package dev.reunion.web;

import dev.reunion.support.PostgresSupport;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.ApplicationContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("prod")
class ProdClockAbsentTest {
    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        PostgresSupport.recreate("kam_prod");
        String password = PostgresSupport.password();
        registry.add("spring.datasource.url", () -> "jdbc:postgresql://127.0.0.1:5432/kam_prod");
        registry.add("spring.datasource.username", () -> "reunion_app");
        registry.add("spring.datasource.password", () -> password);
        registry.add("spring.flyway.url", () -> "jdbc:postgresql://127.0.0.1:5432/kam_prod");
        registry.add("spring.flyway.user", () -> "postgres");
        registry.add("spring.flyway.password", () -> password);
        registry.add("DB_PASSWORD", () -> password);
        registry.add("DB_MIGRATION_PASSWORD", () -> password);
        registry.add("VIABILITY_KEY", () -> "prod-test-key");
        registry.add("VAPID_PUBLIC_KEY", () -> "prod-test-public");
        registry.add("VAPID_PRIVATE_KEY", () -> "prod-test-private");
        registry.add("EMAIL_WEBHOOK_SECRET", () -> "prod-test-webhook");
        registry.add("SMTP_HOST", () -> "127.0.0.1");
        registry.add("app.test-clock", () -> "false");
    }

    @Autowired
    ApplicationContext context;
    @LocalServerPort
    int port;

    @Test
    void productionDoesNotExposeTheTestClock() throws Exception {
        assertTrue(context.getBeansOfType(TestClockController.class).isEmpty());
        var response = HttpClient.newHttpClient().send(
                HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/test/clock"))
                        .header("Content-Type", "application/json")
                        .POST(HttpRequest.BodyPublishers.ofString("{\"instant\":\"2026-12-07T08:00:00Z\"}"))
                        .build(),
                HttpResponse.BodyHandlers.ofString());
        assertTrue(response.statusCode() == 401 || response.statusCode() == 403, response.body());
        assertTrue(!response.body().contains("\"now\""), response.body());
    }
}
