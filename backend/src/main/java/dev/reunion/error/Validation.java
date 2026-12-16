package dev.reunion.error;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class Validation {
    private Validation() {
    }

    public static ApiException of(String field, String reason) {
        return of(Map.of(field, reason));
    }

    public static ApiException of(Map<String, String> reasons) {
        var ordered = new LinkedHashMap<>(reasons);
        return new ApiException(ErrorCode.VALIDATION, Map.of(
                "fields", List.copyOf(ordered.keySet()),
                "reasons", ordered));
    }
}
