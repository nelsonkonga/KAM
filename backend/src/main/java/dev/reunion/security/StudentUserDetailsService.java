package dev.reunion.security;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class StudentUserDetailsService implements UserDetailsService {
    private final JdbcClient jdbc;

    public StudentUserDetailsService(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public UserDetails loadUserByUsername(String username) {
        return jdbc.sql("""
                        SELECT id, class_id, full_name, email::text, password_hash, email_verified, active, preferred_language
                        FROM students WHERE email = :email
                        """)
                .param("email", username)
                .query((rs, n) -> new StudentPrincipal(
                        rs.getLong("id"),
                        rs.getLong("class_id"),
                        rs.getString("full_name"),
                        rs.getString("email"),
                        rs.getString("password_hash"),
                        rs.getBoolean("email_verified"),
                        rs.getBoolean("active"),
                        rs.getString("preferred_language")))
                .optional()
                .orElseThrow(() -> new UsernameNotFoundException("unknown"));
    }
}
