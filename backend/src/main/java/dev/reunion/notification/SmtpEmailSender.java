package dev.reunion.notification;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.stereotype.Component;

@Component
@Profile("prod")
public class SmtpEmailSender implements EmailSender {
    private static final Logger log = LoggerFactory.getLogger(SmtpEmailSender.class);
    private final JavaMailSender mail;
    private final String from;

    public SmtpEmailSender(JavaMailSender mail, @Value("${app.email.from}") String from) {
        this.mail = mail;
        this.from = from;
    }

    @Override
    public void send(String to, String subject, String body) {
        var message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(to);
        message.setSubject(subject);
        message.setText(body);
        mail.send(message);
    }

    @Override
    public boolean configured() {
        if (!(mail instanceof JavaMailSenderImpl impl)) {
            return true;
        }
        String host = impl.getHost() == null ? "" : impl.getHost().trim();
        String user = impl.getUsername() == null ? "" : impl.getUsername().trim();
        String password = impl.getPassword() == null ? "" : impl.getPassword();
        if (host.isEmpty() || host.equalsIgnoreCase("localhost") || host.equals("127.0.0.1")) {
            return false;
        }
        return !user.isEmpty() && !password.isBlank();
    }

    @Override
    public boolean probe() {
        if (!configured()) {
            return false;
        }
        if (!(mail instanceof JavaMailSenderImpl impl)) {
            return true;
        }
        try {
            impl.testConnection();
            return true;
        } catch (Exception exception) {
            log.warn("smtp probe failed host={} port={}", impl.getHost(), impl.getPort());
            return false;
        }
    }
}
