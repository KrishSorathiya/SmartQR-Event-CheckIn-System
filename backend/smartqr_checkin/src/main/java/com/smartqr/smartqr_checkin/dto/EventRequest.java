package com.smartqr.smartqr_checkin.dto;

import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public record EventRequest(
        @NotBlank(message = "Event title is required.")
        @Size(min = 2, max = 150, message = "Event title must be between 2 and 150 characters.")
        String title,

        @Size(max = 2000, message = "Description must be 2000 characters or fewer.")
        String description,

        @NotBlank(message = "Venue is required.")
        @Size(min = 2, max = 200, message = "Venue must be between 2 and 200 characters.")
        String venue,

        @NotNull(message = "Event date is required.")
        @FutureOrPresent(message = "Event date cannot be in the past.")
        LocalDateTime eventDate,

        @Size(max = 500, message = "Redirect URL must be 500 characters or fewer.")
        String redirectUrl
) {
}
