package dev.reunion.schema;

import dev.reunion.support.PostgresSupport;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.fail;

class SchemaRulesTest {
    private static String url;

    @BeforeAll
    static void migrate() throws Exception {
        PostgresSupport.recreate("kam_schema");
        url = "jdbc:postgresql://127.0.0.1:5432/kam_schema";
        Flyway flyway = Flyway.configure()
                .dataSource(url, "postgres", PostgresSupport.password())
                .locations("classpath:db/migration")
                .load();
        flyway.migrate();
        flyway.migrate();
        try (Connection connection = open("postgres")) {
            seed(connection);
        }
    }

    @Test
    void overlapRulesAndVisibility() throws Exception {
        try (Connection connection = open("postgres")) {
            assertRejected(connection, """
                    INSERT INTO meeting_participants (meeting_id, student_id)
                    VALUES (2, 1)
                    """);
            update(connection, """
                    INSERT INTO meeting (group_id, organizer_id, starts_at, ends_at, title, description, status, announced_at, meeting_type, location)
                    VALUES (1, 1, '2026-12-07 10:00+00', '2026-12-07 11:00+00', 'Suite', '', 'announced', now(), 'in_person', 'Salle')
                    """);
            update(connection, """
                    INSERT INTO meeting_participants (meeting_id, student_id)
                    VALUES ((SELECT max(id) FROM meeting), 1)
                    """);
            update(connection, """
                    INSERT INTO meeting_participants (meeting_id, student_id, conflict_accepted)
                    VALUES (2, 1, true)
                    """);
            update(connection, """
                    UPDATE meeting
                    SET status = 'cancelled', cancellation_reason = 'gone', cancelled_at = now()
                    WHERE id = 1
                    """);
            update(connection, """
                    INSERT INTO meeting (group_id, organizer_id, starts_at, ends_at, title, description, status, announced_at, meeting_type, location)
                    VALUES (1, 1, '2026-12-07 09:00+00', '2026-12-07 09:30+00', 'Libre', '', 'announced', now(), 'in_person', 'Salle')
                    """);
            update(connection, """
                    INSERT INTO meeting_participants (meeting_id, student_id)
                    VALUES ((SELECT max(id) FROM meeting), 1)
                    """);

            try (Statement statement = connection.createStatement();
                 ResultSet columns = statement.executeQuery("""
                         SELECT column_name FROM information_schema.columns
                         WHERE table_name = 'v_busy_slots' ORDER BY ordinal_position
                         """)) {
                List<String> names = new ArrayList<>();
                while (columns.next()) {
                    names.add(columns.getString(1));
                }
                assertEquals(List.of("starts_at", "ends_at", "group_name"), names);
            }
            try (Statement statement = connection.createStatement()) {
                statement.execute("SET enable_seqscan = off");
                try (ResultSet plan = statement.executeQuery("""
                        EXPLAIN SELECT 1 FROM meeting_participants
                        WHERE student_id = 1 AND active AND span && tstzrange('2026-12-07 09:00+00', '2026-12-07 10:00+00')
                        """)) {
                    StringBuilder text = new StringBuilder();
                    while (plan.next()) {
                        text.append(plan.getString(1)).append('\n');
                    }
                    assertTrue(text.toString().contains("idx_mp_student_active_span"), text.toString());
                } finally {
                    statement.execute("SET enable_seqscan = on");
                }
            }
        }
    }

    @Test
    void registryIsAppendOnlyAndChained() throws Exception {
        try (Connection connection = open("postgres")) {
            for (int i = 0; i < 1000; i++) {
                update(connection, "SELECT append_registry_entry('login', NULL, '{\"n\":%d}'::jsonb, clock_timestamp())".formatted(i));
            }
            assertNull(chain(connection));
            int before = count(connection);
            ExecutorService pool = Executors.newFixedThreadPool(10);
            CountDownLatch start = new CountDownLatch(1);
            List<Future<?>> tasks = new ArrayList<>();
            for (int thread = 0; thread < 50; thread++) {
                int id = thread;
                tasks.add(pool.submit(() -> {
                    try {
                        if (!start.await(10, TimeUnit.SECONDS)) {
                            throw new IllegalStateException("late");
                        }
                        try (Connection worker = open("postgres")) {
                            update(worker, "SELECT append_registry_entry('login_failed', NULL, '{\"t\":%d}'::jsonb, clock_timestamp())".formatted(id));
                        }
                        return null;
                    } catch (Exception exception) {
                        throw new IllegalStateException(exception);
                    }
                }));
            }
            start.countDown();
            for (Future<?> task : tasks) {
                task.get(30, TimeUnit.SECONDS);
            }
            pool.shutdown();
            assertEquals(before + 50, count(connection));
            assertNull(chain(connection));
            try (Statement statement = connection.createStatement();
                 ResultSet ids = statement.executeQuery("SELECT id FROM registry_entries ORDER BY id")) {
                long previous = 0;
                while (ids.next()) {
                    long id = ids.getLong(1);
                    if (previous != 0) {
                        assertEquals(previous + 1, id);
                    }
                    previous = id;
                }
            }

            assertRejected(connection, "UPDATE registry_entries SET event_type = 'login' WHERE id = (SELECT min(id) FROM registry_entries)");
            try (Connection app = open("reunion_app")) {
                assertRejected(app, "UPDATE registry_entries SET event_type = 'login'");
                assertRejected(app, "DELETE FROM registry_entries");
                assertRejected(app, "TRUNCATE registry_entries");
            }
            try {
                update(connection, "SET ROLE reunion_registry_maintenance");
                update(connection, "UPDATE registry_entries SET hash = repeat('ab', 32) WHERE id = (SELECT min(id) FROM registry_entries)");
            } finally {
                update(connection, "RESET ROLE");
            }
            Long broken = chain(connection);
            assertTrue(broken != null && broken > 0);
        }
    }

    @Test
    void ownerCannotBeRevokedAndNominationCannotCycle() throws Exception {
        try (Connection connection = open("postgres")) {
            update(connection, """
                    INSERT INTO students (id, class_id, full_name, email, password_hash, matricule, phone)
                    VALUES (2, 1, 'Bea', 'bea@schema.test', 'hash-hash-hash-hash-hash-hash', 'M-BEA', '+237600000002')
                    """);
            update(connection, """
                    INSERT INTO admin_grants (class_id, student_id, nominated_by)
                    VALUES (1, 2, 1)
                    """);
            assertRejected(connection, "UPDATE admin_grants SET revoked_at = now() WHERE student_id = 1");
            assertRejected(connection, "UPDATE admin_grants SET nominated_by = 2 WHERE student_id = 1");
            assertRejected(connection, """
                    INSERT INTO meeting (group_id, organizer_id, starts_at, ends_at, title, status, announced_at, meeting_type, location)
                    VALUES (1, 1, '2026-12-08 10:00+00', '2026-12-08 10:00+00', 'Nul', 'announced', now(), 'in_person', 'Salle')
                    """);
        }
    }

    private static void seed(Connection connection) throws SQLException {
        if (count(connection, "SELECT count(*) FROM classrooms") > 0) {
            return;
        }
        connection.setAutoCommit(false);
        try (Statement statement = connection.createStatement()) {
            statement.execute("""
                    INSERT INTO students (id, class_id, full_name, email, password_hash, email_verified, matricule, phone)
                    VALUES (1, 1, 'Ada', 'ada@schema.test', 'hash-hash-hash-hash-hash-hash', true, 'M-ADA', '+237600000001')
                    """);
            statement.execute("INSERT INTO classrooms (id, name, owner_id, invite_code) VALUES (1, 'L3', 1, 'TESTCODE')");
            statement.execute("INSERT INTO admin_grants (class_id, student_id) VALUES (1, 1)");
            statement.execute("""
                    INSERT INTO project_group (id, class_id, name, chief_id, status, typical_duration_blocks)
                    VALUES (1, 1, 'Atlas', 1, 'validated', 4)
                    """);
            statement.execute("INSERT INTO group_members (group_id, student_id, role) VALUES (1, 1, 'chief')");
            statement.execute("""
                    INSERT INTO meeting (id, group_id, organizer_id, starts_at, ends_at, title, description, status, announced_at, meeting_type, location)
                    VALUES
                      (1, 1, 1, '2026-12-07 09:00+00', '2026-12-07 10:00+00', 'Secret', 'prive', 'announced', now(), 'in_person', 'Salle'),
                      (2, 1, 1, '2026-12-07 09:30+00', '2026-12-07 10:30+00', 'Autre', '', 'announced', now(), 'in_person', 'Salle')
                    """);
            statement.execute("INSERT INTO meeting_participants (meeting_id, student_id) VALUES (1, 1)");
            statement.execute("SELECT setval('students_id_seq', 2, false)");
            statement.execute("SELECT setval('meeting_id_seq', 3, false)");
        }
        connection.commit();
        connection.setAutoCommit(true);
    }

    private static Connection open(String user) throws SQLException {
        return DriverManager.getConnection(url, user, "reunion_app".equals(user) ? PostgresSupport.password() : PostgresSupport.password());
    }

    private static void update(Connection connection, String sql) throws SQLException {
        try (Statement statement = connection.createStatement()) {
            statement.execute(sql);
        }
    }

    private static void assertRejected(Connection connection, String sql) {
        try (Statement statement = connection.createStatement()) {
            statement.execute(sql);
            fail("expected rejection for " + sql);
        } catch (SQLException exception) {
            assertTrue(exception.getSQLState() != null);
        }
    }

    private static Long chain(Connection connection) throws SQLException {
        try (Statement statement = connection.createStatement();
             ResultSet result = statement.executeQuery("SELECT verify_registry_chain()")) {
            result.next();
            long value = result.getLong(1);
            return result.wasNull() ? null : value;
        }
    }

    private static int count(Connection connection) throws SQLException {
        return count(connection, "SELECT count(*) FROM registry_entries");
    }

    private static int count(Connection connection, String sql) throws SQLException {
        try (Statement statement = connection.createStatement();
             ResultSet result = statement.executeQuery(sql)) {
            result.next();
            return result.getInt(1);
        }
    }
}
