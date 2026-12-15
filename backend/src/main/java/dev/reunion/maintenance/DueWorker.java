package dev.reunion.maintenance;

import dev.reunion.notification.NotificationService;
import dev.reunion.revise.ReviseReminderService;
import dev.reunion.viability.ViabilityService;
import dev.reunion.vote.VoteService;
import org.springframework.context.annotation.Profile;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@Profile("!test")
public class DueWorker {
    private final NotificationService notifications;
    private final VoteService votes;
    private final MaintenanceService maintenance;
    private final ViabilityService viability;
    private final ReviseReminderService reviseReminders;

    public DueWorker(
            NotificationService notifications,
            VoteService votes,
            MaintenanceService maintenance,
            ViabilityService viability,
            ReviseReminderService reviseReminders) {
        this.notifications = notifications;
        this.votes = votes;
        this.maintenance = maintenance;
        this.viability = viability;
        this.reviseReminders = reviseReminders;
    }

    @Scheduled(fixedDelay = 60_000)
    public void tick() {
        reviseReminders.enqueueDue();
        notifications.tick();
        votes.closeDue();
        maintenance.run();
        viability.flush();
    }
}
