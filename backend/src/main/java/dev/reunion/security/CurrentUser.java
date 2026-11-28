package dev.reunion.security;

import dev.reunion.clock.AppClock;
import dev.reunion.error.ApiException;
import dev.reunion.error.ErrorCode;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.sql.Timestamp;

@Component
public class CurrentUser {
    private final StudentUserDetailsService users;
    private final JdbcClient jdbc;
    private final AppClock clock;

    public CurrentUser(StudentUserDetailsService users, JdbcClient jdbc, AppClock clock) {
        this.users = users;
        this.jdbc = jdbc;
        this.clock = clock;
    }

    public StudentPrincipal require() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof StudentPrincipal principal)) {
            throw new ApiException(ErrorCode.AUTH_REQUIRED);
        }
        var fresh = (StudentPrincipal) users.loadUserByUsername(principal.email());
        if (!fresh.active() || !fresh.verified()) {
            throw new ApiException(ErrorCode.DROITS);
        }
        jdbc.sql("UPDATE students SET last_active_at = :now WHERE id = :id")
                .param("now", Timestamp.from(clock.now()))
                .param("id", fresh.id())
                .update();
        return fresh;
    }
}
