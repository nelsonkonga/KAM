package dev.reunion.registry;

public enum RegistryEvent {
    MEETING_ANNOUNCED("meeting_announced"),
    MEETING_CANCELLED("meeting_cancelled"),
    MEETING_MOVED("meeting_moved"),
    PARTICIPANT_ADDED("participant_added"),
    PARTICIPANT_REMOVED("participant_removed"),
    NOTIFICATION_SENT("notification_sent"),
    NOTIFICATION_FAILED("notification_failed"),
    NOTIFICATION_RETRIED("notification_retried"),
    EMAIL_DELIVERY_STATUS("email_delivery_status"),
    PUSH_SENT("push_sent"),
    PUSH_EXPIRED("push_expired"),
    ATTENDANCE_RECORDED("attendance_recorded"),
    ATTENDANCE_CORRECTED("attendance_corrected"),
    VOTE_LAUNCHED("vote_launched"),
    VOTE_CLOSED("vote_closed"),
    NON_VOTER_RECORDED("non_voter_recorded"),
    ADMIN_GRANTED("admin_granted"),
    ADMIN_REVOKED("admin_revoked"),
    OWNERSHIP_TRANSFERRED("ownership_transferred"),
    OWNERSHIP_SUCCESSION("ownership_succession"),
    CLASS_PARAM_CHANGED("class_param_changed"),
    TIMETABLE_CHANGED("timetable_changed"),
    GROUP_PROPOSED("group_proposed"),
    GROUP_VALIDATED("group_validated"),
    GROUP_REFUSED("group_refused"),
    CHIEF_DESIGNATED("chief_designated"),
    CHIEF_UNREACHABLE_NOTED("chief_unreachable_noted"),
    GROUP_CHANGE_ACCEPTED("group_change_accepted"),
    CONFLICT_ACCEPTED("conflict_accepted"),
    MEMBER_REMOVED("member_removed"),
    STUDENT_DEPARTED("student_departed"),
    ACCESS_EXPIRED("access_expired"),
    ACCESS_REOPENED("access_reopened"),
    LOGIN("login"),
    LOGIN_FAILED("login_failed"),
    PASSWORD_CHANGED("password_changed"),
    EMAIL_CHANGED("email_changed"),
    MEMBER_ADDED("member_added"),
    MEMBER_ROLE_CHANGED("member_role_changed"),
    GROUP_CHANGE_REQUESTED("group_change_requested"),
    VOTE_CAST("vote_cast"),
    SUBJECT_IMPORTED("subject_imported"),
    SUBJECT_PUBLISHED("subject_published"),
    SUBJECT_RESTORED("subject_restored"),
    SUBJECT_DELETED("subject_deleted"),
    SUBJECT_MANAGER_GRANTED("subject_manager_granted"),
    SUBJECT_MANAGER_REVOKED("subject_manager_revoked");

    private final String code;

    RegistryEvent(String code) {
        this.code = code;
    }

    public String code() {
        return code;
    }
}
