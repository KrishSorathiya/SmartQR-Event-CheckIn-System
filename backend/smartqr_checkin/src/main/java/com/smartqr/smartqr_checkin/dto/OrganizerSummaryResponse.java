package com.smartqr.smartqr_checkin.dto;

import com.smartqr.smartqr_checkin.Entity.User;

public record OrganizerSummaryResponse(
        Long id,
        String username
) {
    public static OrganizerSummaryResponse from(User user) {
        if (user == null) {
            return null;
        }
        return new OrganizerSummaryResponse(user.getId(), user.getUsername());
    }
}
