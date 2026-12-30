package com.smartqr.smartqr_checkin.dto;

import com.smartqr.smartqr_checkin.Entity.Event;

import java.time.LocalDateTime;

public record EventResponse(
        Long id,
        String title,
        String description,
        String venue,
        LocalDateTime eventDate,
        String registrationUrl,
        String redirectUrl,
        OrganizerSummaryResponse organizer,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static EventResponse from(Event event) {
        return new EventResponse(
                event.getId(),
                event.getTitle(),
                event.getDescription(),
                event.getVenue(),
                event.getEventDate(),
                event.getRegistrationUrl(),
                event.getRedirectUrl(),
                OrganizerSummaryResponse.from(event.getOrganizer()),
                event.getCreatedAt(),
                event.getUpdatedAt()
        );
    }
}
