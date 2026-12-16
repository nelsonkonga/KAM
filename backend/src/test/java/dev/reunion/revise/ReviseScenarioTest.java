package dev.reunion.revise;

import dev.reunion.notification.FakeEmailSender;
import dev.reunion.support.PostgresSupport;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.net.URI;
import java.net.URLDecoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import java.io.ByteArrayOutputStream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class ReviseScenarioTest {
    private static final String PASSWORD = "phrase-secrete-12";

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        PostgresSupport.recreate("kam_revise");
        String password = PostgresSupport.password();
        registry.add("spring.datasource.url", () -> "jdbc:postgresql://127.0.0.1:5432/kam_revise");
        registry.add("spring.datasource.username", () -> "reunion_app");
        registry.add("spring.datasource.password", () -> password);
        registry.add("spring.flyway.url", () -> "jdbc:postgresql://127.0.0.1:5432/kam_revise");
        registry.add("spring.flyway.user", () -> "postgres");
        registry.add("spring.flyway.password", () -> password);
        registry.add("app.test-clock", () -> "true");
    }

    @Autowired
    JsonMapper json;
    @Autowired
    FakeEmailSender emails;
    @Autowired
    ReviseReminderService reminders;

    @org.springframework.boot.test.web.server.LocalServerPort
    int port;

    @Test
    void importPublishSyncAndRejectStudentImport() throws Exception {
        var ada = user();
        var bea = user();
        String invite = ada.register("Ada", "ada@classe.test", "L3 Informatique");
        bea.register("Bea", "bea@classe.test", null, invite);
        ada.verify("ada@classe.test");
        bea.verify("bea@classe.test");
        ada.login("ada@classe.test");
        bea.login("bea@classe.test");

        var seeded = bea.get("/api/revise/subjects");
        assertEquals(200, seeded.status(), seeded.body);
        assertTrue(seeded.body.contains("admin-reseau") || seeded.body.contains("Administration"), seeded.body);

        byte[] pack = Files.readAllBytes(Path.of("..", "packs", "exemple-types.kam.json"));
        var studentImport = bea.postFile("/api/revise/subjects/import", "exemple.kam.json", pack, "application/json");
        assertEquals(403, studentImport.status(), studentImport.body);
        assertEquals("DROITS", json.readTree(studentImport.body).path("code").asString());

        var imported = ada.postFile("/api/revise/subjects/import", "exemple.kam.json", pack, "application/json");
        assertEquals(200, imported.status(), imported.body);
        long subjectId = json.readTree(imported.body).path("subjectId").asLong();
        var publish = ada.post("/api/revise/subjects/" + subjectId + "/publish", Map.of("notes", "v1"));
        assertEquals(200, publish.status(), publish.body);

        var listed = bea.get("/api/revise/subjects");
        assertEquals(200, listed.status(), listed.body);
        assertTrue(listed.body.contains("exemple-types"));

        var other = bea.get("/api/revise/subjects/" + subjectId);
        assertEquals(200, other.status());
        assertFalse(other.body.contains("bea@classe.test"));

        String eventId = UUID.randomUUID().toString();
        var first = bea.post("/api/revise/sync", Map.of(
                "subjectId", subjectId,
                "cursor", 0,
                "events", List.of(Map.of(
                        "client_event_id", eventId,
                        "item_id", "q-01",
                        "result", "correct",
                        "mode", "practice",
                        "client_at", "2026-12-15T10:00:00Z"))));
        assertEquals(200, first.status(), first.body);
        var again = bea.post("/api/revise/sync", Map.of(
                "subjectId", subjectId,
                "cursor", 0,
                "events", List.of(Map.of(
                        "client_event_id", eventId,
                        "item_id", "q-01",
                        "result", "incorrect",
                        "mode", "practice",
                        "client_at", "2026-12-15T10:00:01Z"))));
        assertEquals(200, again.status(), again.body);
        JsonNode events = json.readTree(again.body).path("events");
        assertEquals(1, events.size());
        assertEquals("correct", events.get(0).path("result").asString());

        var adaEvents = ada.post("/api/revise/sync", Map.of("subjectId", subjectId, "cursor", 0, "events", List.of()));
        assertEquals(200, adaEvents.status(), adaEvents.body);
        assertEquals(0, json.readTree(adaEvents.body).path("events").size());

        var html = """
                {"format":"kam-pack","schemaVersion":1,"matiere":{"id":"x","titre":"X","langue":"fr"},
                "themes":[{"id":"a","titre":"A","poids":1}],"sources":[],"formats_examen":[],
                "bareme":{"bonne":1,"mauvaise":0,"absente":0},"fiches":[],"glossaire":[],
                "items":[{"id":"q1","type":"qcm","theme":"a","enonce":"<script>x</script>","choix":["a","b"],"reponses":[0],"corrige":{"statut":"officiel"}}]}
                """.getBytes(StandardCharsets.UTF_8);
        var bad = ada.postFile("/api/revise/subjects/import", "bad.kam.json", html, "application/json");
        assertEquals(400, bad.status(), bad.body);

        var zip = zipSlip();
        var slip = ada.postFile("/api/revise/subjects/import", "bad.kam.zip", zip, "application/zip");
        assertEquals(400, slip.status(), slip.body);

        byte[] aiken = Files.readAllBytes(Path.of("..", "packs", "exemple.aiken.txt"));
        var aikenImport = ada.postFile("/api/revise/subjects/import", "exemple.aiken.txt", aiken, "text/plain");
        assertEquals(200, aikenImport.status(), aikenImport.body);
        assertTrue(json.readTree(aikenImport.body).path("report").path("ok").asBoolean());

        var stats = ada.get("/api/revise/subjects/" + subjectId + "/stats");
        assertEquals(200, stats.status(), stats.body);
        assertTrue(json.readTree(stats.body).path("students").asInt() >= 2);

        var studentStats = bea.get("/api/revise/subjects/" + subjectId + "/stats");
        assertEquals(403, studentStats.status(), studentStats.body);

        var settings = bea.put("/api/revise/settings?subjectId=" + subjectId, Map.of(
                "remind", true,
                "remindHour", 19,
                "remindMinute", 5,
                "timezone", "Europe/Paris",
                "dailyGoal", 20,
                "examAt", "",
                "examLabel", "SN"));
        assertEquals(200, settings.status(), settings.body);

        ada.post("/api/test/clock", Map.of("instant", "2026-12-15T18:05:00Z"));
        int sent = reminders.enqueueDue();
        assertTrue(sent >= 1, "rappel attendu");
        int againRemind = reminders.enqueueDue();
        assertEquals(0, againRemind);
    }

    private static byte[] zipSlip() throws Exception {
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        try (ZipOutputStream zip = new ZipOutputStream(buffer)) {
            zip.putNextEntry(new ZipEntry("../evil.txt"));
            zip.write("no".getBytes(StandardCharsets.UTF_8));
            zip.closeEntry();
        }
        return buffer.toByteArray();
    }

    private User user() {
        return new User(port, json, emails);
    }

    static final class User {
        final int port;
        final JsonMapper json;
        final FakeEmailSender emails;
        final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
        String csrf = "";
        String session = "";

        User(int port, JsonMapper json, FakeEmailSender emails) {
            this.port = port;
            this.json = json;
            this.emails = emails;
        }

        String register(String name, String email, String className) throws Exception {
            return register(name, email, className, null);
        }

        String register(String name, String email, String className, String invite) throws Exception {
            prepare();
            var body = new LinkedHashMap<String, Object>();
            body.put("fullName", name);
            body.put("email", email);
            body.put("password", PASSWORD);
            body.put("matricule", "M-" + email.replace("@", "-"));
            body.put("phone", "+2376" + (Math.floorMod(email.hashCode(), 90_000_000) + 10_000_000));
            if (className != null) body.put("className", className);
            if (invite != null) body.put("inviteCode", invite);
            var reply = post("/api/auth/register", body);
            assertEquals(200, reply.status(), reply.body);
            return json.readTree(reply.body).path("inviteCode").asString();
        }

        void verify(String email) throws Exception {
            String token = null;
            for (var mail : emails.sent()) {
                if (email.equals(mail.to()) && mail.body().contains("token=")) {
                    token = mail.body().substring(mail.body().indexOf("token=") + 6).trim();
                }
            }
            prepare();
            assertEquals(200, post("/api/auth/verify-email", Map.of("token", token)).status());
        }

        void login(String email) throws Exception {
            prepare();
            assertEquals(200, post("/api/auth/login", Map.of("email", email, "password", PASSWORD)).status());
        }

        Reply get(String path) throws Exception {
            return call("GET", path, null, "application/json", csrf, session, true);
        }

        Reply post(String path, Map<String, Object> body) throws Exception {
            prepare();
            return call("POST", path, json.writeValueAsString(body).getBytes(StandardCharsets.UTF_8), "application/json", csrf, session, true);
        }

        Reply put(String path, Map<String, Object> body) throws Exception {
            prepare();
            return call("PUT", path, json.writeValueAsString(body).getBytes(StandardCharsets.UTF_8), "application/json", csrf, session, true);
        }

        Reply postFile(String path, String filename, byte[] bytes, String mime) throws Exception {
            prepare();
            String boundary = "kamtestboundary";
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            out.write(("--" + boundary + "\r\n").getBytes(StandardCharsets.UTF_8));
            out.write(("Content-Disposition: form-data; name=\"file\"; filename=\"" + filename + "\"\r\n").getBytes(StandardCharsets.UTF_8));
            out.write(("Content-Type: " + mime + "\r\n\r\n").getBytes(StandardCharsets.UTF_8));
            out.write(bytes);
            out.write(("\r\n--" + boundary + "--\r\n").getBytes(StandardCharsets.UTF_8));
            return call("POST", path, out.toByteArray(), "multipart/form-data; boundary=" + boundary, csrf, session, true);
        }

        private void prepare() throws Exception {
            if (!csrf.isBlank()) return;
            call("GET", "/api/auth/csrf", null, "application/json", "", "", true);
        }

        private Reply call(String method, String path, byte[] body, String contentType, String csrfToken, String sessionToken, boolean store) throws Exception {
            var builder = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path)).timeout(Duration.ofSeconds(20));
            if (!sessionToken.isBlank() || !csrfToken.isBlank()) {
                var parts = new ArrayList<String>();
                if (!sessionToken.isBlank()) parts.add("KAM_SESSION=" + sessionToken);
                if (!csrfToken.isBlank()) parts.add("XSRF-TOKEN=" + csrfToken);
                builder.header("Cookie", String.join("; ", parts));
            }
            if (!method.equals("GET") && !csrfToken.isBlank()) builder.header("X-XSRF-TOKEN", csrfToken);
            if (body == null) builder.method(method, HttpRequest.BodyPublishers.noBody());
            else {
                builder.header("Content-Type", contentType);
                builder.method(method, HttpRequest.BodyPublishers.ofByteArray(body));
            }
            var response = http.send(builder.build(), HttpResponse.BodyHandlers.ofString());
            if (store) {
                for (String header : response.headers().allValues("set-cookie")) {
                    String pair = header.split(";", 2)[0];
                    int eq = pair.indexOf('=');
                    if (eq < 0) continue;
                    String name = pair.substring(0, eq).trim();
                    String value = URLDecoder.decode(pair.substring(eq + 1).trim(), StandardCharsets.UTF_8);
                    if ("XSRF-TOKEN".equals(name)) csrf = value;
                    if ("KAM_SESSION".equals(name) && !value.isBlank()) session = value;
                }
            }
            return new Reply(response.statusCode(), response.body());
        }
    }

    record Reply(int status, String body) {
    }
}
