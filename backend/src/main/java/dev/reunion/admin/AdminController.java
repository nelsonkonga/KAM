package dev.reunion.admin;

import dev.reunion.security.CurrentUser;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
public class AdminController {
    private final AdminService admins;
    private final CurrentUser current;

    public AdminController(AdminService admins, CurrentUser current) {
        this.admins = admins;
        this.current = current;
    }

    public record StudentBody(Long studentId) {
    }

    @GetMapping("/api/admins")
    public Object list() {
        return admins.list(current.require());
    }

    @PostMapping("/api/admins")
    public Map<String, String> grant(@RequestBody StudentBody body) {
        admins.grant(current.require(), body.studentId());
        return Map.of("status", "ok");
    }

    @PostMapping("/api/admins/{studentId}/revoke")
    public Map<String, String> revoke(@PathVariable long studentId) {
        admins.revoke(current.require(), studentId);
        return Map.of("status", "ok");
    }

    @PostMapping("/api/class/ownership/transfer")
    public Map<String, String> transfer(@RequestBody StudentBody body) {
        admins.transfer(current.require(), body.studentId());
        return Map.of("status", "ok");
    }
}
