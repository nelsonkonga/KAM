package dev.reunion.notification;

import java.util.List;

public interface ClassAlerts {
    void studentDeparted(long classId, long studentId, List<Long> chiefIds);

    void groupChangeRequested(long requestId);

    void chiefUnreachable(long groupId);

    void memberRemoved(long groupId, long studentId);
}
