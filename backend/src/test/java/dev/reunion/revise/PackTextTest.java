package dev.reunion.revise;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PackTextTest {
    private final JsonMapper json = JsonMapper.builder().build();

    @Test
    void aikenProducesTwoQcm() {
        var pack = PackText.parse("demo.aiken", """
                Combien font 2 + 2 ?
                A. 3
                B. 4
                ANSWER: B

                SNMP utilise UDP.
                A. Vrai
                B. Faux
                ANSWER: A
                """, json);
        assertEquals(2, pack.path("items").size());
        assertEquals(1, pack.path("items").get(0).path("reponses").get(0).asInt());
        assertTrue(PackValidator.validate(pack, java.util.Set.of(), null).ok());
    }
}
