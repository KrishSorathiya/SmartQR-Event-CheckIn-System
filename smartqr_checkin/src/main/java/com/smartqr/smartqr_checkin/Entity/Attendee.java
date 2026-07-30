package com.smartqr.smartqr_checkin.Entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "attendees", uniqueConstraints = {
        // Prevents the same person from registering twice for the same event
        @UniqueConstraint(columnNames = {"event_id", "email"})
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Attendee {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "event_id", nullable = false)
    @ToString.Exclude
    @JsonIgnore
    private Event event;

    @NotBlank(message = "Full name is required")
    private String fullName;

    @Email(message = "Valid email is required")
    @NotBlank(message = "Email is required")
    private String email;

    // Unique secret string generated for QR code and emailed to attendee
    @Column(unique = true, nullable = false)
    private String ticketPayload;

    @Builder.Default
    private boolean isPresent = false;

    // Logged when the organizer scans the ticket at the door
    private LocalDateTime checkInTime;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime enrolledAt;
}
