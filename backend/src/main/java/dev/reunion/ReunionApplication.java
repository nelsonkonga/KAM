package dev.reunion;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class ReunionApplication {
    public static void main(String[] args) {
        SpringApplication.run(ReunionApplication.class, args);
    }
}
