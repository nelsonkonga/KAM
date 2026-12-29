package dev.reunion.registry;

import dev.reunion.clock.AppClock;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

import java.sql.Timestamp;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.Map;

@Component
public class Registry {
    private final JdbcClient jdbc;
    private final AppClock clock;
    private final JsonMapper json;

    public Registry(JdbcClient jdbc, AppClock clock, JsonMapper json) {
        this.jdbc = jdbc;
        this.clock = clock;
        this.json = json;
    }

    public long append(RegistryEvent event, Long actorId, long classId, Collection<Long> studentIds, Map<String, Object> payload) {
        var body = new LinkedHashMap<String, Object>();
        if (payload != null) {
            body.putAll(payload);
        }
        body.put("classId", classId);
        body.put("studentIds", studentIds.stream().distinct().sorted().toList());
        return jdbc.sql("SELECT append_registry_entry(:type, :actor, CAST(:payload AS jsonb), :at)")
                .param("type", event.code())
                .param("actor", actorId)
                .param("payload", json.writeValueAsString(body))
                .param("at", Timestamp.from(clock.now()))
                .query(Long.class)
                .single();
    }
}
