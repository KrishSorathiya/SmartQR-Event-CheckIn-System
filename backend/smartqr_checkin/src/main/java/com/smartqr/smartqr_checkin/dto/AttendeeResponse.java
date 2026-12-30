package com.smartqr.smartqr_checkin.dto;

import com.smartqr.smartqr_checkin.Entity.Attendee;

import java.time.LocalDateTime;

public record AttendeeResponse(
        Long id,
        String fullName,
        String email,
        String ticketPayload,
        boolean present,
        LocalDateTime checkInTime,
        LocalDateTime enrolledAt
) {
    public static AttendeeResponse from(Attendee attendee) {
        return new AttendeeResponse(
                attendee.getId(),
                attendee.getFullName(),
                attendee.getEmail(),
                attendee.getTicketPayload(),
                attendee.isPresent(),
                attendee.getCheckInTime(),
                attendee.getEnrolledAt()
        );
    }
}
