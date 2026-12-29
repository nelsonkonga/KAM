package dev.reunion.error;

public enum ErrorCode {
    AUTH_REQUIRED(401),
    AUTH_INVALID(401),
    EMAIL_NOT_VERIFIED(403),
    RATE_LIMITED(429),
    DROITS(403),
    PARTICIPANTS_INVALIDES(422),
    FORME(422),
    DELAI(422),
    COURS(422),
    QUOTA(422),
    CONFLIT(409),
    INVITE_REQUIRED(400),
    INVITE_INVALID(404),
    VALIDATION(400),
    NOT_FOUND(404),
    ARCHIVED(423),
    ACCESS_EXPIRED(403),
    HORS_DELAI(422),
    SUJET_INTERDIT(422),
    NOT_RECORDED(409),
    SMS_FORBIDDEN(400),
    SIGNATURE(401),
    CALCULATION_UNAVAILABLE(503),
    MAIL_UNAVAILABLE(503);

    private final int status;

    ErrorCode(int status) {
        this.status = status;
    }

    public int status() {
        return status;
    }
}
