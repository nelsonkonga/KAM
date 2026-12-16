package dev.reunion.error;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.mail.MailException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestControllerAdvice
public class ApiExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<Map<String, Object>> api(ApiException exception) {
        return ResponseEntity.status(exception.status()).body(exception.body());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> invalid(MethodArgumentNotValidException exception) {
        var reasons = new LinkedHashMap<String, String>();
        for (var error : exception.getBindingResult().getFieldErrors()) {
            reasons.putIfAbsent(error.getField(), "invalid");
        }
        return ResponseEntity.badRequest().body(Map.of(
                "code", "VALIDATION",
                "fields", List.copyOf(reasons.keySet()),
                "reasons", reasons));
    }

    @ExceptionHandler(MailException.class)
    public ResponseEntity<Map<String, Object>> mail(MailException exception) {
        log.warn("mail unavailable", exception);
        return ResponseEntity.status(ErrorCode.MAIL_UNAVAILABLE.status())
                .body(Map.of("code", "MAIL_UNAVAILABLE"));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> unexpected(Exception exception) {
        log.error("request failed", exception);
        Throwable root = exception;
        while (root.getCause() != null && root.getCause() != root) {
            root = root.getCause();
        }
        var body = new LinkedHashMap<String, Object>();
        body.put("code", "ERREUR");
        body.put("hint", root.getClass().getSimpleName());
        if (root.getMessage() != null && !root.getMessage().isBlank()) {
            body.put("detail", root.getMessage());
        }
        return ResponseEntity.internalServerError().body(body);
    }
}
