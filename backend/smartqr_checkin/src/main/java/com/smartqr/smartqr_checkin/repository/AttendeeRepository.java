package com.smartqr.smartqr_checkin.repository;

import com.smartqr.smartqr_checkin.Entity.Attendee;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface AttendeeRepository extends JpaRepository<Attendee, Long> {

    // Used by organizer scanner to find attendee by QR payload
    Optional<Attendee> findByTicketPayload(String ticketPayload);

    // Atomic conditional update to prevent concurrent double check-in (TOCTOU)
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE Attendee a SET a.isPresent = true, a.checkInTime = :checkInTime " +
            "WHERE a.id = :id AND a.isPresent = false")
    int markPresentIfNotAlready(@Param("id") Long id, @Param("checkInTime") LocalDateTime checkInTime);

    // Duplicate enrollment prevention
    boolean existsByEventIdAndEmail(Long eventId, String email);

    // Live attendance count for an event
    long countByEventIdAndIsPresentTrue(Long eventId);

    // Present attendees ordered by check-in time
    List<Attendee> findByEventIdAndIsPresentTrueOrderByCheckInTimeDesc(Long eventId);

    // All attendees for an event
    List<Attendee> findByEventId(Long eventId);
}
