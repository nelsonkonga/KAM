package dev.reunion.error;

import java.util.LinkedHashMap;
import java.util.Map;

public final class ApiException extends RuntimeException {
    private final ErrorCode code;
    private final Map<String, Object> body;

    public ApiException(ErrorCode code) {
        this(code, Map.of());
    }

    public ApiException(ErrorCode code, Map<String, Object> extra) {
        super(code.name());
        this.code = code;
        this.body = new LinkedHashMap<>();
        this.body.put("code", code.name());
        extra.forEach(this.body::put);
    }

    public ErrorCode code() {
        return code;
    }

    public int status() {
        return code.status();
    }

    public Map<String, Object> body() {
        return body;
    }
}
