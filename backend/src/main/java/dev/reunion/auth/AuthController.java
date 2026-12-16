package dev.reunion.auth;

import dev.reunion.security.CurrentUser;
import dev.reunion.security.StudentPrincipal;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.constraints.NotBlank;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
public class AuthController {
    private final AuthService auth;
    private final CurrentUser current;
    private final JdbcClient jdbc;

    public AuthController(AuthService auth, CurrentUser current, JdbcClient jdbc) {
        this.auth = auth;
        this.current = current;
        this.jdbc = jdbc;
    }

    public record RegisterRequest(String fullName, String email, String password, String className,
                                 String inviteCode, String matricule, String phone, Boolean smsConsent) {
    }

    public record LoginRequest(String email, String password) {
    }

    public record TokenRequest(String token) {
    }

    public record ResetRequest(String token, String password) {
    }

    public record PasswordRequest(String current, String next) {
    }

    public record EmailChangeRequest(String password, String email) {
    }

    public record ProfileRequest(String fullName, String language) {
    }

    @GetMapping("/api/auth/csrf")
    public Map<String, String> csrf(CsrfToken token) {
        return Map.of("status", "ok", "token", token.getToken());
    }

    @GetMapping("/api/auth/channels")
    public Map<String, Object> channels() {
        return auth.bootstrap();
    }

    @GetMapping("/api/auth/invite/{code}")
    public Map<String, Object> invite(@org.springframework.web.bind.annotation.PathVariable String code) {
        return auth.invitePreview(code);
    }

    @PostMapping("/api/auth/register")
    public Map<String, Object> register(@RequestBody RegisterRequest request) {
        return auth.register(
                request.fullName(),
                request.email(),
                request.password(),
                request.className(),
                request.inviteCode(),
                request.matricule(),
                request.phone(),
                Boolean.TRUE.equals(request.smsConsent()));
    }

    @PostMapping("/api/auth/verify-email")
    public Map<String, String> verify(@RequestBody TokenRequest request) {
        auth.verifyEmail(request.token());
        return Map.of("status", "ok");
    }

    @PostMapping("/api/auth/login")
    public Map<String, Object> login(@RequestBody LoginRequest request, HttpServletRequest http, HttpServletResponse response) {
        var principal = auth.login(request.email(), request.password(), http, response);
        return profile(principal);
    }

    @PostMapping("/api/auth/logout")
    public Map<String, String> logout(HttpServletRequest request) {
        auth.logout(request);
        return Map.of("status", "ok");
    }

    @PostMapping("/api/auth/forgot-password")
    public Map<String, String> forgot(@RequestBody LoginRequest request) {
        auth.forgotPassword(request.email());
        return Map.of("status", "ok");
    }

    @PostMapping("/api/auth/reset-password")
    public Map<String, String> reset(@RequestBody ResetRequest request) {
        auth.resetPassword(request.token(), request.password());
        return Map.of("status", "ok");
    }

    @GetMapping("/api/me")
    public Map<String, Object> me() {
        return profile(current.require());
    }

    @PatchMapping("/api/me")
    public Map<String, Object> update(@RequestBody ProfileRequest request) {
        var actor = current.require();
        auth.updateProfile(actor, request.fullName(), request.language());
        return profile(current.require());
    }

    @PostMapping("/api/me/password")
    public Map<String, String> password(@RequestBody PasswordRequest request) {
        auth.changePassword(current.require(), request.current(), request.next());
        return Map.of("status", "ok");
    }

    @PostMapping("/api/me/email")
    public Map<String, String> email(@RequestBody EmailChangeRequest request) {
        auth.requestEmailChange(current.require(), request.password(), request.email());
        return Map.of("status", "ok");
    }

    @PostMapping("/api/auth/confirm-email")
    public Map<String, String> confirmEmail(@RequestBody TokenRequest request) {
        auth.confirmEmailChange(request.token());
        return Map.of("status", "ok");
    }

    private Map<String, Object> profile(StudentPrincipal principal) {
        var row = jdbc.sql("""
                        SELECT s.full_name, s.email::text AS email, s.preferred_language, c.name AS class_name, c.owner_id,
                               EXISTS (
                                 SELECT 1 FROM admin_grants g
                                 WHERE g.class_id = s.class_id AND g.student_id = s.id AND g.revoked_at IS NULL
                               ) AS admin
                        FROM students s JOIN classrooms c ON c.id = s.class_id
                        WHERE s.id = :id
                        """)
                .param("id", principal.id())
                .query((rs, n) -> Map.<String, Object>of(
                        "id", principal.id(),
                        "fullName", rs.getString("full_name"),
                        "email", rs.getString("email"),
                        "language", rs.getString("preferred_language"),
                        "classId", principal.classId(),
                        "className", rs.getString("class_name"),
                        "owner", rs.getLong("owner_id") == principal.id(),
                        "admin", rs.getBoolean("admin")))
                .single();
        return row;
    }
}
