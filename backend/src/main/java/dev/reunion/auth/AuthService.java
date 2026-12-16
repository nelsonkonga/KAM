package dev.reunion.auth;

import dev.reunion.clock.AppClock;
import dev.reunion.error.ApiException;
import dev.reunion.error.ErrorCode;
import dev.reunion.error.Validation;
import dev.reunion.notification.EmailSender;
import dev.reunion.registry.Registry;
import dev.reunion.registry.RegistryEvent;
import dev.reunion.security.StudentPrincipal;
import dev.reunion.text.Texts;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.sql.Timestamp;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class AuthService {
    private final JdbcClient jdbc;
    private final PasswordEncoder passwords;
    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository securityContexts;
    private final Registry registry;
    private final AppClock clock;
    private final EmailSender email;
    private final Texts texts;
    private final LoginRateLimiter limiter;
    private final TransactionTemplate transactions;
    private final ChannelHealth channels;
    private final String baseUrl;

    public AuthService(
            JdbcClient jdbc,
            PasswordEncoder passwords,
            AuthenticationManager authenticationManager,
            SecurityContextRepository securityContexts,
            Registry registry,
            AppClock clock,
            EmailSender email,
            Texts texts,
            LoginRateLimiter limiter,
            TransactionTemplate transactions,
            ChannelHealth channels,
            @org.springframework.beans.factory.annotation.Value("${app.base-url}") String baseUrl) {
        this.jdbc = jdbc;
        this.passwords = passwords;
        this.authenticationManager = authenticationManager;
        this.securityContexts = securityContexts;
        this.registry = registry;
        this.clock = clock;
        this.email = email;
        this.texts = texts;
        this.limiter = limiter;
        this.transactions = transactions;
        this.channels = channels;
        this.baseUrl = baseUrl;
    }

    public Map<String, Object> register(String fullName, String email, String password, String className,
                                        String inviteCode, String matricule, String phone, boolean smsConsent) {
        var reasons = new LinkedHashMap<String, String>();
        if (fullName == null || fullName.isBlank()) reasons.put("fullName", "required");
        else if (fullName.length() > 200) reasons.put("fullName", "tooLong");
        String normalized = email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
        if (normalized.isBlank()) reasons.put("email", "required");
        else if (!normalized.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+") || normalized.length() > 200) {
            reasons.put("email", "email");
        }
        if (password == null || password.isBlank()) reasons.put("password", "required");
        else if (password.length() < 12) reasons.put("password", "password");
        else if (password.length() > 200) reasons.put("password", "tooLong");
        putIf(reasons, "matricule", matriculeReason(matricule));
        putIf(reasons, "phone", phoneReason(phone));
        if (!reasons.isEmpty()) throw Validation.of(reasons);
        String number = normalizePhone(phone);
        String idNumber = normalizeMatricule(matricule);
        String hash = passwords.encode(password);
        Created created;
        try {
            created = transactions.execute(status -> insertAccount(
                    fullName.trim(), normalized, hash, className, inviteCode, idNumber, number, smsConsent));
        } catch (DataIntegrityViolationException exception) {
            throw Validation.of(conflictField(exception), "taken");
        }
        boolean emailSent = false;
        if (channels.emailAvailable()) {
            String token = TokenHasher.newToken();
            transactions.executeWithoutResult(status -> storeToken(created.studentId, "email_verify", token, Duration.ofHours(24), null));
            try {
                this.email.send(normalized, texts.text("email.verify.subject", "fr"),
                        texts.text("email.verify.body", "fr", baseUrl + "/verify?token=" + token));
                emailSent = true;
            } catch (RuntimeException exception) {
                jdbc.sql("UPDATE students SET email_verified = true WHERE id = :id")
                        .param("id", created.studentId).update();
            }
        } else {
            jdbc.sql("UPDATE students SET email_verified = true WHERE id = :id")
                    .param("id", created.studentId).update();
        }
        var result = new java.util.LinkedHashMap<String, Object>();
        result.put("status", "ok");
        result.put("emailSent", emailSent);
        result.put("createdClass", created.createdClass);
        result.put("className", created.className);
        if (created.inviteCode != null) result.put("inviteCode", created.inviteCode);
        return result;
    }

    public Map<String, Object> bootstrap() {
        boolean hasClass = jdbc.sql("SELECT EXISTS (SELECT 1 FROM classrooms)").query(Boolean.class).single();
        return Map.of("hasClass", hasClass, "channels", channels.snapshot());
    }

    public Map<String, Object> invitePreview(String code) {
        String normalized = normalizeInvite(code);
        var row = jdbc.sql("SELECT name FROM classrooms WHERE invite_code = :code AND status = 'active'")
                .param("code", normalized)
                .query(String.class)
                .optional();
        if (row.isEmpty()) {
            throw new ApiException(ErrorCode.INVITE_INVALID);
        }
        return Map.of("className", row.get(), "inviteCode", normalized);
    }

    private Created insertAccount(String fullName, String email, String hash, String className,
                                  String inviteCode, String matricule, String phone, boolean smsConsent) {
        String invite = normalizeInvite(inviteCode);
        Long existingClass = jdbc.sql("SELECT id FROM classrooms LIMIT 1").query(Long.class).optional().orElse(null);
        if (existingClass == null) {
            if (className == null || className.isBlank()) {
                throw Validation.of("className", "required");
            }
            long studentId = jdbc.sql("SELECT nextval('students_id_seq')").query(Long.class).single();
            long classId = jdbc.sql("SELECT nextval('classrooms_id_seq')").query(Long.class).single();
            String name = className.trim();
            String code = newInviteCode();
            insertStudent(studentId, classId, fullName, email, hash, matricule, phone, smsConsent);
            jdbc.sql("INSERT INTO classrooms (id, name, owner_id, invite_code) VALUES (:id, :name, :owner, :code)")
                    .param("id", classId)
                    .param("name", name)
                    .param("owner", studentId)
                    .param("code", code)
                    .update();
            jdbc.sql("""
                            INSERT INTO admin_grants (class_id, student_id, nominated_by, nominated_at)
                            VALUES (:classId, :studentId, NULL, :now)
                            """)
                    .param("classId", classId)
                    .param("studentId", studentId)
                    .param("now", Timestamp.from(clock.now()))
                    .update();
            registry.append(RegistryEvent.ADMIN_GRANTED, studentId, classId, List.of(studentId),
                    Map.of("studentId", studentId, "nominatedBy", ""));
            return new Created(studentId, true, name, code);
        }
        if (invite.isBlank()) {
            throw new ApiException(ErrorCode.INVITE_REQUIRED);
        }
        var found = jdbc.sql("SELECT id, name FROM classrooms WHERE invite_code = :code AND status = 'active'")
                .param("code", invite)
                .query((rs, n) -> new Object[]{rs.getLong("id"), rs.getString("name")})
                .optional()
                .orElseThrow(() -> new ApiException(ErrorCode.INVITE_INVALID));
        long classId = (Long) found[0];
        String name = (String) found[1];
        long studentId = jdbc.sql("SELECT nextval('students_id_seq')").query(Long.class).single();
        insertStudent(studentId, classId, fullName, email, hash, matricule, phone, smsConsent);
        return new Created(studentId, false, name, invite);
    }

    private void insertStudent(long studentId, long classId, String fullName, String email, String hash,
                               String matricule, String phone, boolean smsConsent) {
        jdbc.sql("""
                        INSERT INTO students (id, class_id, full_name, email, password_hash, matricule, phone, sms_consent)
                        VALUES (:id, :classId, :name, :email, :hash, :matricule, :phone, :sms)
                        """)
                .param("id", studentId)
                .param("classId", classId)
                .param("name", fullName)
                .param("email", email)
                .param("hash", hash)
                .param("matricule", matricule)
                .param("phone", phone)
                .param("sms", smsConsent)
                .update();
    }

    private static String newInviteCode() {
        String alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        java.security.SecureRandom random = new java.security.SecureRandom();
        StringBuilder builder = new StringBuilder(8);
        for (int i = 0; i < 8; i += 1) {
            builder.append(alphabet.charAt(random.nextInt(alphabet.length())));
        }
        return builder.toString();
    }

    private static String normalizeInvite(String code) {
        if (code == null) return "";
        return code.trim().toUpperCase(Locale.ROOT).replaceAll("[^A-Z0-9]", "");
    }

    private static String matriculeReason(String value) {
        String trimmed = value == null ? "" : value.trim();
        if (trimmed.isBlank()) return "required";
        if (trimmed.length() < 2) return "tooShort";
        if (trimmed.length() > 32) return "tooLong";
        return null;
    }

    private static String phoneReason(String value) {
        String digits = digitsPhone(value);
        if (value == null || value.isBlank()) return "required";
        if (!digits.matches("\\+[1-9][0-9]{7,14}")) return "phone";
        return null;
    }

    private static void putIf(Map<String, String> reasons, String field, String reason) {
        if (reason != null) reasons.put(field, reason);
    }

    private static String digitsPhone(String value) {
        String digits = value == null ? "" : value.replaceAll("[^0-9+]", "");
        if (digits.startsWith("00")) digits = "+" + digits.substring(2);
        if (!digits.startsWith("+")) digits = "+" + digits.replace("+", "");
        return digits;
    }

    private static String normalizeMatricule(String value) {
        String trimmed = value == null ? "" : value.trim();
        String reason = matriculeReason(trimmed);
        if (reason != null) throw Validation.of("matricule", reason);
        return trimmed;
    }

    private static String normalizePhone(String value) {
        String digits = digitsPhone(value);
        String reason = phoneReason(value);
        if (reason != null) throw Validation.of("phone", reason);
        return digits;
    }

    private static String conflictField(DataIntegrityViolationException exception) {
        String message = String.valueOf(exception.getMostSpecificCause().getMessage()).toLowerCase(Locale.ROOT);
        if (message.contains("phone")) return "phone";
        if (message.contains("matricule")) return "matricule";
        return "email";
    }

    private record Created(long studentId, boolean createdClass, String className, String inviteCode) {
    }

    @Transactional
    public void verifyEmail(String token) {
        long studentId = consume(token, "email_verify");
        jdbc.sql("UPDATE students SET email_verified = true WHERE id = :id").param("id", studentId).update();
    }

    public StudentPrincipal login(String email, String password, HttpServletRequest request, HttpServletResponse response) {
        String normalized = email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
        limiter.check(normalized);
        try {
            var authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(normalized, password));
            var principal = (StudentPrincipal) authentication.getPrincipal();
            if (!principal.verified()) {
                throw new ApiException(ErrorCode.EMAIL_NOT_VERIFIED);
            }
            if (!principal.active()) {
                throw new ApiException(ErrorCode.DROITS);
            }
            limiter.succeed(normalized);
            SecurityContext context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(authentication);
            SecurityContextHolder.setContext(context);
            securityContexts.saveContext(context, request, response);
            transactions.executeWithoutResult(status -> {
                registry.append(RegistryEvent.LOGIN, principal.id(), principal.classId(), List.of(principal.id()), Map.of());
                jdbc.sql("UPDATE students SET last_active_at = :now WHERE id = :id")
                        .param("now", Timestamp.from(clock.now()))
                        .param("id", principal.id())
                        .update();
            });
            return principal;
        } catch (BadCredentialsException exception) {
            limiter.fail(normalized);
            transactions.executeWithoutResult(status -> recordFailure(normalized));
            throw new ApiException(ErrorCode.AUTH_INVALID);
        }
    }

    private void recordFailure(String email) {
        var row = jdbc.sql("SELECT id, class_id FROM students WHERE email = :email")
                .param("email", email)
                .query((rs, n) -> new long[]{rs.getLong("id"), rs.getLong("class_id")})
                .optional();
        if (row.isPresent()) {
            registry.append(RegistryEvent.LOGIN_FAILED, row.get()[0], row.get()[1], List.of(row.get()[0]), Map.of());
        }
    }

    public void logout(HttpServletRequest request) {
        var session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        SecurityContextHolder.clearContext();
    }

    public void forgotPassword(String email) {
        if (!channels.emailAvailable()) {
            throw new ApiException(ErrorCode.MAIL_UNAVAILABLE);
        }
        String normalized = email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
        var row = jdbc.sql("""
                        SELECT id, preferred_language, email_verified
                        FROM students WHERE email = :email AND active
                        """)
                .param("email", normalized)
                .query((rs, n) -> new Object[]{rs.getLong("id"), rs.getString("preferred_language"), rs.getBoolean("email_verified")})
                .optional();
        if (row.isEmpty() || !(Boolean) row.get()[2]) {
            return;
        }
        long studentId = (Long) row.get()[0];
        String language = (String) row.get()[1];
        String token = TokenHasher.newToken();
        transactions.executeWithoutResult(status -> storeToken(studentId, "password_reset", token, Duration.ofHours(1), null));
        try {
            this.email.send(normalized, texts.text("email.reset.subject", language),
                    texts.text("email.reset.body", language, baseUrl + "/reset?token=" + token));
        } catch (RuntimeException exception) {
            throw new ApiException(ErrorCode.MAIL_UNAVAILABLE);
        }
    }

    @Transactional
    public void resetPassword(String token, String password) {
        validatePassword(password);
        long studentId = consume(token, "password_reset");
        var located = locate(studentId);
        jdbc.sql("UPDATE students SET password_hash = :hash WHERE id = :id")
                .param("hash", passwords.encode(password))
                .param("id", studentId)
                .update();
        registry.append(RegistryEvent.PASSWORD_CHANGED, studentId, located[1], List.of(studentId), Map.of());
    }

    @Transactional
    public void changePassword(StudentPrincipal actor, String current, String next) {
        validatePassword(next);
        var hash = jdbc.sql("SELECT password_hash FROM students WHERE id = :id")
                .param("id", actor.id()).query(String.class).single();
        if (!passwords.matches(current, hash)) {
            throw new ApiException(ErrorCode.AUTH_INVALID);
        }
        jdbc.sql("UPDATE students SET password_hash = :hash WHERE id = :id")
                .param("hash", passwords.encode(next))
                .param("id", actor.id())
                .update();
        registry.append(RegistryEvent.PASSWORD_CHANGED, actor.id(), actor.classId(), List.of(actor.id()), Map.of());
    }

    public void requestEmailChange(StudentPrincipal actor, String password, String nextEmail) {
        var hash = jdbc.sql("SELECT password_hash FROM students WHERE id = :id")
                .param("id", actor.id()).query(String.class).single();
        if (!passwords.matches(password, hash)) {
            throw new ApiException(ErrorCode.AUTH_INVALID);
        }
        String normalized = nextEmail == null ? "" : nextEmail.trim().toLowerCase(Locale.ROOT);
        if (!normalized.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+") || normalized.length() > 200) {
            throw Validation.of("email", "email");
        }
        String token = TokenHasher.newToken();
        transactions.executeWithoutResult(status ->
                storeToken(actor.id(), "email_change", token, Duration.ofHours(24), normalized));
        email.send(normalized, texts.text("email.change.subject", actor.language()),
                texts.text("email.change.body", actor.language(), baseUrl + "/verify?token=" + token + "&purpose=email"));
    }

    @Transactional
    public void confirmEmailChange(String token) {
        var row = jdbc.sql("""
                        SELECT id, student_id, payload->>'email' AS email
                        FROM auth_tokens
                        WHERE token_hash = :hash AND purpose = 'email_change' AND consumed_at IS NULL AND expires_at > :now
                        """)
                .param("hash", TokenHasher.hash(token))
                .param("now", Timestamp.from(clock.now()))
                .query((rs, n) -> new Object[]{rs.getLong("id"), rs.getLong("student_id"), rs.getString("email")})
                .optional()
                .orElseThrow(() -> new ApiException(ErrorCode.FORME));
        long studentId = (Long) row[1];
        String email = (String) row[2];
        var located = locate(studentId);
        jdbc.sql("UPDATE students SET email = :email WHERE id = :id")
                .param("email", email)
                .param("id", studentId)
                .update();
        jdbc.sql("UPDATE auth_tokens SET consumed_at = :now WHERE id = :id")
                .param("now", Timestamp.from(clock.now()))
                .param("id", (Long) row[0])
                .update();
        registry.append(RegistryEvent.EMAIL_CHANGED, studentId, located[1], List.of(studentId), Map.of());
    }

    @Transactional
    public void updateProfile(StudentPrincipal actor, String fullName, String language) {
        if (language != null && !language.equals("fr") && !language.equals("en")) {
            throw Validation.of("language", "invalid");
        }
        if (fullName != null && fullName.isBlank()) {
            throw Validation.of("fullName", "required");
        }
        if (fullName != null && fullName.length() > 200) {
            throw Validation.of("fullName", "tooLong");
        }
        if (fullName != null) {
            jdbc.sql("UPDATE students SET full_name = :name WHERE id = :id")
                    .param("name", fullName.trim()).param("id", actor.id()).update();
        }
        if (language != null) {
            jdbc.sql("UPDATE students SET preferred_language = :language WHERE id = :id")
                    .param("language", language).param("id", actor.id()).update();
        }
    }

    private void storeToken(long studentId, String purpose, String token, Duration ttl, String email) {
        jdbc.sql("""
                        INSERT INTO auth_tokens (student_id, purpose, token_hash, expires_at, payload)
                        VALUES (:student, :purpose, :hash, :expires, CAST(:payload AS jsonb))
                        """)
                .param("student", studentId)
                .param("purpose", purpose)
                .param("hash", TokenHasher.hash(token))
                .param("expires", Timestamp.from(clock.now().plus(ttl)))
                .param("payload", email == null ? "{}" : "{\"email\":\"" + email.replace("\"", "") + "\"}")
                .update();
    }

    private long consume(String token, String purpose) {
        if (token == null || token.isBlank()) {
            throw new ApiException(ErrorCode.FORME);
        }
        var id = jdbc.sql("""
                        UPDATE auth_tokens
                        SET consumed_at = :now
                        WHERE token_hash = :hash AND purpose = :purpose AND consumed_at IS NULL AND expires_at > :now
                        RETURNING student_id
                        """)
                .param("now", Timestamp.from(clock.now()))
                .param("hash", TokenHasher.hash(token))
                .param("purpose", purpose)
                .query(Long.class)
                .optional()
                .orElseThrow(() -> new ApiException(ErrorCode.FORME));
        return id;
    }

    private long[] locate(long studentId) {
        return jdbc.sql("SELECT id, class_id FROM students WHERE id = :id")
                .param("id", studentId)
                .query((rs, n) -> new long[]{rs.getLong("id"), rs.getLong("class_id")})
                .single();
    }

    private static void validatePassword(String password) {
        if (password == null || password.isBlank()) throw Validation.of("password", "required");
        if (password.length() < 12) throw Validation.of("password", "password");
        if (password.length() > 200) throw Validation.of("password", "tooLong");
    }
}
