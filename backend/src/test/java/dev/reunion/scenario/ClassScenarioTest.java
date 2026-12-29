package dev.reunion.scenario;

import dev.reunion.maintenance.MaintenanceService;
import dev.reunion.notification.FakeEmailSender;
import dev.reunion.notification.NotificationService;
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
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class ClassScenarioTest {
    private static final String PASSWORD = "phrase-secrete-12";
    private static final Instant OPENING = Instant.parse("2026-12-07T08:00:00Z");

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        PostgresSupport.recreate("kam_api");
        String password = PostgresSupport.password();
        registry.add("spring.datasource.url", () -> "jdbc:postgresql://127.0.0.1:5432/kam_api");
        registry.add("spring.datasource.username", () -> "reunion_app");
        registry.add("spring.datasource.password", () -> password);
        registry.add("spring.flyway.url", () -> "jdbc:postgresql://127.0.0.1:5432/kam_api");
        registry.add("spring.flyway.user", () -> "postgres");
        registry.add("spring.flyway.password", () -> password);
        registry.add("app.test-clock", () -> "true");
    }

    @Autowired
    JsonMapper json;
    @Autowired
    FakeEmailSender emails;
    @Autowired
    NotificationService notifications;
    @Autowired
    MaintenanceService maintenance;

    @org.springframework.boot.test.web.server.LocalServerPort
    int port;

    @Test
    void classFollowsTheMeetingRules() throws Exception {
        var ada = user();
        var bea = user();
        var cyril = user();
        var dora = user();

        String invite = ada.register("Ada", "ada@classe.test", "L3 Informatique");
        bea.register("Bea", "bea@classe.test", null, invite);
        cyril.register("Cyril", "cyril@classe.test", null, invite);
        dora.register("Dora", "dora@classe.test", null, invite);
        var unverified = ada.post("/api/auth/login", Map.of("email", "ada@classe.test", "password", PASSWORD));
        assertEquals(403, unverified.status(), unverified.body);
        assertEquals("EMAIL_NOT_VERIFIED", code(unverified));

        ada.verify("ada@classe.test");
        bea.verify("bea@classe.test");
        cyril.verify("cyril@classe.test");
        dora.verify("dora@classe.test");
        ada.login("ada@classe.test");
        bea.login("bea@classe.test");
        cyril.login("cyril@classe.test");
        dora.login("dora@classe.test");
        assertTrue(ada.me().path("owner").asBoolean());
        assertEquals("fr", bea.me().path("language").asString());
        assertEquals(200, bea.patch("/api/me", Map.of("language", "en")).status());
        assertEquals("en", bea.me().path("language").asString());

        assertStatus(ada.post("/api/test/clock", Map.of("instant", OPENING.toString())), 200);
        long adaId = ada.me().path("id").asLong();
        long beaId = bea.me().path("id").asLong();
        long cyrilId = cyril.me().path("id").asLong();
        long doraId = dora.me().path("id").asLong();

        long atlas = id(ada.post("/api/groups", Map.of(
                "name", "Atlas",
                "memberIds", List.of(adaId, beaId, cyrilId),
                "typicalDurationBlocks", 4)));
        assertStatus(ada.post("/api/groups/" + atlas + "/validate", Map.of()), 200);
        assertStatus(ada.post("/api/groups/" + atlas + "/deputies", Map.of("studentId", beaId)), 200);
        long brume = id(bea.post("/api/groups", Map.of(
                "name", "Brume",
                "memberIds", List.of(beaId, doraId))));
        assertStatus(ada.post("/api/groups/" + brume + "/validate", Map.of()), 200);

        String secret = "TITRE-SECRET-ATLAS";
        var exact = meeting(atlas, List.of(adaId, beaId), "2026-12-08T08:00:00Z", "2026-12-08T09:00:00Z", secret, false, null);
        var announced = ada.post("/api/meetings", exact);
        assertEquals(200, announced.status(), announced.body);
        long meetingId = announced.json(json).path("id").asLong();
        notifications.tick();
        assertTrue(emails.sent().stream().anyMatch(mail -> mail.to().equals("ada@classe.test") && mail.subject().contains("Réunion")));
        assertTrue(emails.sent().stream().anyMatch(mail -> mail.to().equals("bea@classe.test") && mail.subject().contains("Meeting")));

        var early = ada.post("/api/meetings", meeting(atlas, List.of(adaId), "2026-12-08T07:45:00Z", "2026-12-08T08:45:00Z", "trop tot", false, null));
        assertEquals(422, early.status(), early.body);
        assertEquals("DELAI", code(early));
        assertTrue(early.json(json).path("freeSlots").isArray());

        var overlap = ada.post("/api/meetings", meeting(atlas, List.of(adaId), "2026-12-08T08:30:00Z", "2026-12-08T09:30:00Z", "chevauche", false, null));
        assertEquals(409, overlap.status(), overlap.body);
        assertEquals("CONFLIT", code(overlap));
        assertFalse(overlap.body.contains(secret));
        assertFalse(overlap.body.contains("participantIds"));
        assertTrue(overlap.body.contains("Ada"));
        assertTrue(overlap.body.contains("Atlas"));

        var adjacent = ada.post("/api/meetings", meeting(atlas, List.of(adaId), "2026-12-08T09:00:00Z", "2026-12-08T10:00:00Z", "Juste apres", false, null));
        assertEquals(200, adjacent.status(), adjacent.body);
        long adjacentId = adjacent.json(json).path("id").asLong();

        assertStatus(ada.post("/api/class/timetable/blocks", Map.of(
                "dayOfWeek", 1, "start", "09:00", "end", "12:00", "label", "Cours")), 200);
        var duringCourse = ada.post("/api/meetings", meeting(atlas, List.of(adaId), "2026-12-14T08:00:00Z", "2026-12-14T09:00:00Z", "Pendant le cours", false, null));
        assertEquals(422, duringCourse.status(), duringCourse.body);
        assertEquals("COURS", code(duringCourse));

        var deputyUrgent = bea.post("/api/meetings", meeting(atlas, List.of(adaId), "2026-12-07T11:00:00Z", "2026-12-07T12:00:00Z", "Urgence adjoint", true, "panne"));
        assertEquals(403, deputyUrgent.status(), deputyUrgent.body);
        var urgent = ada.post("/api/meetings", meeting(atlas, List.of(adaId), "2026-12-07T11:00:00Z", "2026-12-07T12:00:00Z", "Urgence", true, "panne"));
        assertEquals(200, urgent.status(), urgent.body);
        long urgentId = urgent.json(json).path("id").asLong();
        var emergency = ada.get("/api/groups/" + atlas + "/emergency");
        assertEquals(200, emergency.status(), emergency.body);
        assertEquals(1, emergency.json(json).path("used").asInt());
        assertEquals(0, emergency.json(json).path("remaining").asInt());
        assertEquals(403, bea.get("/api/groups/" + atlas + "/emergency").status());
        var quota = ada.post("/api/meetings", meeting(atlas, List.of(adaId), "2026-12-07T13:00:00Z", "2026-12-07T14:00:00Z", "Deuxieme urgence", true, "encore"));
        assertEquals(422, quota.status(), quota.body);
        assertEquals("QUOTA", code(quota));
        assertStatus(ada.post("/api/meetings/" + urgentId + "/cancel", Map.of("reason", "plus la peine")), 200);
        var again = ada.post("/api/meetings", meeting(atlas, List.of(adaId), "2026-12-07T13:00:00Z", "2026-12-07T14:00:00Z", "Urgence rendue", true, "reprise"));
        assertEquals(200, again.status(), again.body);

        var refusedMove = ada.post("/api/meetings/" + adjacentId + "/move", Map.of(
                "groupId", atlas,
                "participantIds", List.of(adaId),
                "startsAt", "2026-12-08T08:00:00Z",
                "endsAt", "2026-12-08T09:00:00Z",
                "title", "Deplacement refuse",
                "meetingType", "in_person",
                "location", "Salle B",
                "reason", "salle prise"));
        assertEquals(409, refusedMove.status(), refusedMove.body);
        assertEquals("announced", ada.get("/api/meetings/" + adjacentId).json(json).path("status").asString());

        assertStatus(ada.post("/api/meetings/" + meetingId + "/participants", Map.of("studentId", cyrilId)), 200);
        assertStatus(ada.post("/api/meetings/" + meetingId + "/participants/" + cyrilId + "/remove", Map.of("reason", "absent du projet")), 200);

        int wins = concurrent(ada, atlas, List.of(adaId, beaId));
        assertEquals(1, wins);

        emails.fail(true);
        var failing = ada.post("/api/meetings", meeting(atlas, List.of(adaId), "2026-12-11T08:00:00Z", "2026-12-11T09:00:00Z", "Sans messagerie", false, null));
        assertEquals(200, failing.status(), failing.body);
        notifications.tick();
        ada.post("/api/test/clock", Map.of("instant", OPENING.plus(Duration.ofMinutes(1)).toString()));
        notifications.tick();
        ada.post("/api/test/clock", Map.of("instant", OPENING.plus(Duration.ofMinutes(6)).toString()));
        notifications.tick();
        ada.post("/api/test/clock", Map.of("instant", OPENING.plus(Duration.ofMinutes(21)).toString()));
        notifications.tick();
        emails.fail(false);
        String inbox = ada.get("/api/inbox").body;
        assertTrue(inbox.contains("E-mail non remis"), inbox);
        assertStatus(ada.post("/api/inbox/read-all", Map.of()), 200);
        assertStatus(ada.post("/api/inbox/read", Map.of("all", true)), 200);
        String after = ada.get("/api/inbox").body;
        assertFalse(after.contains("\"read\":false"), after);
        ada.post("/api/test/clock", Map.of("instant", OPENING.toString()));

        var forbidden = ada.post("/api/votes", Map.of(
                "level", "class", "topic", "administration", "question", "Qui administre ?",
                "options", List.of("Ada", "Bea"), "durationHours", 24));
        assertEquals(422, forbidden.status(), forbidden.body);
        assertEquals("SUJET_INTERDIT", code(forbidden));
        long voteId = id(ada.post("/api/votes", Map.of(
                "level", "class", "topic", "ordinary", "question", "On garde le creneau du mardi ?",
                "options", List.of("oui", "non"), "durationHours", 24)));
        assertStatus(ada.post("/api/votes/" + voteId + "/ballots", Map.of("option", "oui")), 200);
        assertStatus(bea.post("/api/votes/" + voteId + "/ballots", Map.of("option", "non")), 200);
        assertStatus(cyril.post("/api/votes/" + voteId + "/ballots", Map.of("option", "oui")), 200);
        assertStatus(dora.post("/api/votes/" + voteId + "/ballots", Map.of("option", "non")), 200);
        var closed = ada.get("/api/votes/" + voteId);
        assertEquals("closed", closed.json(json).path("status").asString());
        assertTrue(closed.json(json).path("tied").asBoolean());
        assertTrue(closed.json(json).path("resultOption").isNull());

        var hidden = dora.get("/api/meetings/" + meetingId);
        assertEquals(403, hidden.status(), hidden.body);
        assertFalse(hidden.body.contains(secret));
        String busy = dora.get("/api/busy-slots?from=2026-12-01T00:00:00Z&to=2026-12-31T00:00:00Z").body;
        assertTrue(busy.contains("Atlas"));
        assertFalse(busy.contains(secret));

        var brumeMeeting = bea.post("/api/meetings", meeting(brume, List.of(doraId), "2026-12-08T08:00:00Z", "2026-12-08T09:00:00Z", "Brume seule", false, null));
        assertEquals(200, brumeMeeting.status(), brumeMeeting.body);
        long changeId = id(dora.post("/api/group-changes", Map.of("fromGroupId", brume, "toGroupId", atlas)));
        assertTrue(dora.get("/api/group-changes").body.contains(String.valueOf(changeId)));
        assertTrue(ada.get("/api/group-changes").body.contains(String.valueOf(changeId)));
        var preview = dora.get("/api/group-changes/" + changeId);
        assertTrue(preview.body.contains("Atlas"), preview.body);
        assertFalse(preview.body.contains(secret));
        assertStatus(bea.post("/api/group-changes/" + changeId + "/agree-departure", Map.of()), 200);
        assertStatus(ada.post("/api/group-changes/" + changeId + "/agree-arrival", Map.of()), 200);
        assertStatus(dora.post("/api/group-changes/" + changeId + "/confirm", Map.of()), 200);

        assertStatus(ada.post("/api/admins", Map.of("studentId", cyrilId)), 200);
        assertEquals(403, bea.post("/api/admins/" + cyrilId + "/revoke", Map.of()).status());
        assertStatus(ada.post("/api/admins/" + cyrilId + "/revoke", Map.of()), 200);
        assertStatus(ada.post("/api/admins", Map.of("studentId", beaId)), 200);
        assertStatus(ada.post("/api/class/ownership/transfer", Map.of("studentId", beaId)), 200);
        assertEquals(403, ada.post("/api/admins/" + beaId + "/revoke", Map.of()).status());
        assertStatus(bea.post("/api/class/ownership/transfer", Map.of("studentId", adaId)), 200);
        assertStatus(ada.post("/api/admins/" + beaId + "/revoke", Map.of()), 200);

        assertStatus(ada.patch("/api/class/parameters", Map.of("announcementDelayBlocks", 8)), 200);
        assertEquals("announced", ada.get("/api/meetings/" + meetingId).json(json).path("status").asString());
        assertStatus(ada.patch("/api/class/parameters", Map.of("announcementDelayBlocks", 96)), 200);
        var unavailable = ada.get("/api/class/viability");
        assertEquals(200, unavailable.status(), unavailable.body);
        assertFalse(unavailable.json(json).path("available").asBoolean());
        assertEquals("CALCULATION_UNAVAILABLE", unavailable.json(json).path("code").asString());

        var noCsrf = ada.postWithoutCsrf("/api/meetings/" + adjacentId + "/cancel", Map.of("reason", "test"));
        assertEquals(403, noCsrf.status(), noCsrf.body);
        var limited = user();
        for (int attempt = 0; attempt < 5; attempt++) {
            var failed = limited.post("/api/auth/login", Map.of("email", "absent@classe.test", "password", "mauvais-mot-de-passe"));
            assertEquals(401, failed.status(), failed.body);
        }
        assertEquals(429, limited.post("/api/auth/login", Map.of("email", "absent@classe.test", "password", "mauvais-mot-de-passe")).status());

        ada.post("/api/test/clock", Map.of("instant", "2026-12-08T09:05:00Z"));
        var sheet = ada.put("/api/meetings/" + meetingId + "/attendance", Map.of(
                "entries", List.of(
                        Map.of("studentId", adaId, "present", true),
                        Map.of("studentId", beaId, "present", false),
                        Map.of("studentId", doraId, "present", false))));
        assertEquals(200, sheet.status(), sheet.body);
        var corrected = ada.put("/api/meetings/" + meetingId + "/attendance", Map.of(
                "entries", List.of(
                        Map.of("studentId", adaId, "present", true),
                        Map.of("studentId", beaId, "present", true),
                        Map.of("studentId", doraId, "present", false)),
                "reason", "Bea etait la"));
        assertEquals(200, corrected.status(), corrected.body);
        assertTrue(ada.get("/api/meetings/" + meetingId + "/attendance.txt").body.contains("Ada"));
        assertTrue(ada.get("/api/meetings/" + meetingId + "/attendance.pdf").body.startsWith("%PDF"));

        String registry = ada.get("/api/registry").body;
        assertTrue(registry.contains("meeting_announced"), registry);
        assertTrue(registry.contains("notification_retried") || registry.contains("notification_failed"), registry);
        long entryId = ada.get("/api/registry").json(json).get(0).path("id").asLong();

        assertStatus(ada.patch("/api/class/parameters", Map.of("accessRetentionMonths", 1)), 200);
        assertStatus(ada.post("/api/class/archive", Map.of()), 200);
        assertEquals(423, ada.post("/api/groups", Map.of("name", "Trop tard", "memberIds", List.of(adaId))).status());
        ada.post("/api/test/clock", Map.of("instant", "2027-01-10T00:00:00Z"));
        maintenance.run();
        assertEquals("ACCESS_EXPIRED", code(ada.get("/api/class")));
        assertEquals("ACCESS_EXPIRED", code(ada.get("/api/registry")));
        assertEquals(403, bea.post("/api/registry/" + entryId + "/reopen", Map.of("reason", "litige")).status());
        assertStatus(ada.post("/api/registry/" + entryId + "/reopen", Map.of("reason", "litige sur l annonce")), 200);
        assertEquals(200, ada.get("/api/registry/" + entryId).status());
    }

    private int concurrent(User ada, long groupId, List<Long> participants) throws Exception {
        String csrf = ada.csrf;
        String session = ada.session;
        var body = meeting(groupId, participants, "2026-12-10T08:00:00Z", "2026-12-10T09:00:00Z", "Course au creneau", false, null);
        ExecutorService pool = Executors.newFixedThreadPool(8);
        List<Future<Integer>> tasks = new ArrayList<>();
        for (int i = 0; i < 8; i++) {
            tasks.add(pool.submit(() -> ada.call("POST", "/api/meetings", json.writeValueAsString(body), csrf, session, false).status));
        }
        int wins = 0;
        for (Future<Integer> task : tasks) {
            if (task.get() == 200) {
                wins++;
            }
        }
        pool.shutdown();
        return wins;
    }

    private Map<String, Object> meeting(long groupId, List<Long> participants, String start, String end, String title, boolean urgent, String reason) {
        var body = new LinkedHashMap<String, Object>();
        body.put("groupId", groupId);
        body.put("participantIds", participants);
        body.put("startsAt", start);
        body.put("endsAt", end);
        body.put("title", title);
        body.put("description", "");
        body.put("meetingType", "in_person");
        body.put("location", "Salle B");
        body.put("urgent", urgent);
        if (reason != null) {
            body.put("urgencyReason", reason);
        }
        return body;
    }

    private User user() {
        return new User(port, json, emails);
    }

    private long id(Reply reply) throws Exception {
        assertEquals(200, reply.status(), reply.body);
        return reply.json(json).path("id").asLong();
    }

    private void assertStatus(Reply reply, int status) {
        assertEquals(status, reply.status(), reply.body);
    }

    private String code(Reply reply) throws Exception {
        return reply.json(json).path("code").asString();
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
            body.put("phone", phoneFor(email));
            if (className != null) {
                body.put("className", className);
            }
            if (invite != null) {
                body.put("inviteCode", invite);
            }
            var reply = post("/api/auth/register", body);
            assertEquals(200, reply.status(), reply.body);
            return json.readTree(reply.body).path("inviteCode").asString();
        }

        private static String phoneFor(String email) {
            int n = Math.floorMod(email.hashCode(), 90_000_000) + 10_000_000;
            return "+2376" + n;
        }

        void verify(String email) throws Exception {
            String token = null;
            for (var mail : emails.sent()) {
                if (email.equals(mail.to()) && mail.body().contains("token=")) {
                    token = mail.body().substring(mail.body().indexOf("token=") + 6).trim();
                }
            }
            assertTrue(token != null && !token.isBlank(), email);
            prepare();
            assertEquals(200, post("/api/auth/verify-email", Map.of("token", token)).status(), token);
        }

        void login(String email) throws Exception {
            prepare();
            var reply = post("/api/auth/login", Map.of("email", email, "password", PASSWORD));
            assertEquals(200, reply.status(), reply.body);
        }

        JsonNode me() throws Exception {
            var reply = get("/api/me");
            assertEquals(200, reply.status(), reply.body);
            return reply.json(json);
        }

        Reply get(String path) throws Exception {
            return call("GET", path, null, csrf, session, true);
        }

        Reply post(String path, Map<String, Object> body) throws Exception {
            prepare();
            return call("POST", path, json.writeValueAsString(body), csrf, session, true);
        }

        Reply postWithoutCsrf(String path, Map<String, Object> body) throws Exception {
            return call("POST", path, json.writeValueAsString(body), "", session, false);
        }

        Reply patch(String path, Map<String, Object> body) throws Exception {
            prepare();
            return call("PATCH", path, json.writeValueAsString(body), csrf, session, true);
        }

        Reply put(String path, Map<String, Object> body) throws Exception {
            prepare();
            return call("PUT", path, json.writeValueAsString(body), csrf, session, true);
        }

        private void prepare() throws Exception {
            if (!csrf.isBlank()) {
                return;
            }
            Reply reply = call("GET", "/api/auth/csrf", null, "", "", true);
            JsonNode body = json.readTree(reply.body());
            assertEquals(csrf, body.path("token").asString());
        }

        private Reply call(String method, String path, String body, String csrfToken, String sessionToken, boolean store) throws Exception {
            var builder = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path)).timeout(Duration.ofSeconds(20));
            if (!sessionToken.isBlank() || !csrfToken.isBlank()) {
                builder.header("Cookie", cookie(csrfToken, sessionToken));
            }
            if (!method.equals("GET") && !csrfToken.isBlank()) {
                builder.header("X-XSRF-TOKEN", csrfToken);
            }
            if (body == null) {
                builder.method(method, HttpRequest.BodyPublishers.noBody());
            } else {
                builder.header("Content-Type", "application/json");
                builder.method(method, HttpRequest.BodyPublishers.ofString(body));
            }
            var response = http.send(builder.build(), HttpResponse.BodyHandlers.ofString());
            if (store) {
                for (String header : response.headers().allValues("set-cookie")) {
                    String pair = header.split(";", 2)[0];
                    int eq = pair.indexOf('=');
                    if (eq < 0) {
                        continue;
                    }
                    String name = pair.substring(0, eq).trim();
                    String value = URLDecoder.decode(pair.substring(eq + 1).trim(), StandardCharsets.UTF_8);
                    if ("XSRF-TOKEN".equals(name)) {
                        csrf = value;
                    }
                    if ("KAM_SESSION".equals(name) && !value.isBlank()) {
                        session = value;
                    }
                }
            }
            return new Reply(response.statusCode(), response.body());
        }

        private static String cookie(String csrfToken, String sessionToken) {
            var parts = new ArrayList<String>();
            if (!sessionToken.isBlank()) {
                parts.add("KAM_SESSION=" + sessionToken);
            }
            if (!csrfToken.isBlank()) {
                parts.add("XSRF-TOKEN=" + csrfToken);
            }
            return String.join("; ", parts);
        }

    }

    record Reply(int status, String body) {
        JsonNode json(JsonMapper mapper) {
            return mapper.readTree(body);
        }
    }
}
