package com.smartqr.smartqr_checkin.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ScanTicketRequest(
        @NotBlank(message = "Ticket payload is required.")
        @Size(max = 100, message = "Ticket payload is too long.")
        String ticketPayload
) {
}
