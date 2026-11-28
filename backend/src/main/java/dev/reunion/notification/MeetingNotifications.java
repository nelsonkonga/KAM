package dev.reunion.notification;

public interface MeetingNotifications {
    void meetingAnnounced(long meetingId);

    void meetingCancelled(long meetingId);

    void meetingMoved(long oldMeetingId, long newMeetingId);

    void participantAdded(long meetingId, long studentId);

    void participantRemoved(long meetingId, long studentId);
}
