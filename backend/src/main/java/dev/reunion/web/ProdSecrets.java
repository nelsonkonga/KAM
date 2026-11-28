package dev.reunion.web;

import jakarta.annotation.PostConstruct;
import org.springframework.context.annotation.Profile;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

@Component
@Profile("prod")
public class ProdSecrets {
    private final Environment environment;

    public ProdSecrets(Environment environment) {
        this.environment = environment;
    }

    @PostConstruct
    void check() {
        for (String key : new String[]{
                "DB_PASSWORD", "DB_MIGRATION_PASSWORD", "VIABILITY_KEY",
                "VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "EMAIL_WEBHOOK_SECRET", "SMTP_HOST"}) {
            String value = environment.getProperty(key);
            if (value == null || value.isBlank()) {
                throw new IllegalStateException("missing secret " + key);
            }
        }
    }
}
