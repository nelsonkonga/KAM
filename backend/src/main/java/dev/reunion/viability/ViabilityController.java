package dev.reunion.viability;

import dev.reunion.security.CurrentUser;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
public class ViabilityController {
    private final ViabilityService viability;
    private final CurrentUser current;

    public ViabilityController(ViabilityService viability, CurrentUser current) {
        this.viability = viability;
        this.current = current;
    }

    @GetMapping("/api/class/viability")
    public Map<String, Object> dashboard() {
        return viability.dashboard(current.require());
    }
}
