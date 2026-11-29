package dev.reunion.support;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;

public final class PostgresSupport {
    private PostgresSupport() {
    }

    public static String password() {
        String value = System.getenv("REUNION_TEST_JDBC_PASSWORD");
        if (value == null || value.isBlank()) {
            throw new IllegalStateException("REUNION_TEST_JDBC_PASSWORD is required and is not stored in the repository");
        }
        return value;
    }

    public static void recreate(String name) {
        if (!name.matches("[a-z][a-z0-9_]*")) {
            throw new IllegalArgumentException(name);
        }
        String password = password();
        try (Connection connection = DriverManager.getConnection(
                "jdbc:postgresql://127.0.0.1:5432/postgres", "postgres", password)) {
            connection.setAutoCommit(true);
            try (Statement statement = connection.createStatement()) {
                statement.execute("""
                        DO $$
                        BEGIN
                          IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'reunion_app') THEN
                            CREATE ROLE reunion_app LOGIN;
                          END IF;
                        END
                        $$
                        """);
                statement.execute("""
                        SELECT pg_terminate_backend(pid)
                        FROM pg_stat_activity
                        WHERE pid <> pg_backend_pid()
                          AND (usename = 'reunion_app' OR datname = %s)
                        """.formatted(quote(name)));
                statement.execute("ALTER ROLE reunion_app WITH LOGIN PASSWORD " + quote(password));
                statement.execute("""
                        SELECT pg_terminate_backend(pid)
                        FROM pg_stat_activity
                        WHERE datname = %s AND pid <> pg_backend_pid()
                        """.formatted(quote(name)));
                statement.execute("DROP DATABASE IF EXISTS " + name);
                statement.execute("CREATE DATABASE " + name);
            }
        } catch (SQLException exception) {
            throw new IllegalStateException("could not prepare " + name, exception);
        }
    }

    public static String quote(String value) {
        return "'" + value.replace("'", "''") + "'";
    }
}
