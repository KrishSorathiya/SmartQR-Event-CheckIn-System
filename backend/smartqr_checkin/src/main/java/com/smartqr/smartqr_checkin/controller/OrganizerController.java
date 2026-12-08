package com.smartqr.smartqr_checkin.controller;

import com.smartqr.smartqr_checkin.Entity.Attendee;
import com.smartqr.smartqr_checkin.Entity.Event;
import com.smartqr.smartqr_checkin.Entity.User;
import com.smartqr.smartqr_checkin.repository.UserRepository;
import com.smartqr.smartqr_checkin.service.EventService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/organizer")
public class OrganizerController {

    @Autowired
    private EventService eventService;

    @Autowired
    private UserRepository userRepository;

    // ─── PROFILE ─────────────────────────────────────────────────────────────

    // GET /api/organizer/profile
    @GetMapping("/profile")
    public ResponseEntity<?> getProfile(Authentication authentication) {
        try {
            User user = userRepository.findByUsername(authentication.getName())
                    .orElseThrow(() -> new RuntimeException("User not found."));
            return ResponseEntity.ok(user);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ─── EVENT CRUD ───────────────────────────────────────────────────────────

    // POST /api/organizer/events
    @PostMapping("/events")
    public ResponseEntity<?> createEvent(@RequestBody Event event, Authentication authentication) {
        try {
            Event created = eventService.createEvent(event, authentication.getName());
            return ResponseEntity.ok(created);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // PUT /api/organizer/events/{id}
    @PutMapping("/events/{id}")
    public ResponseEntity<?> updateEvent(@PathVariable Long id,
                                         @RequestBody Event event,
                                         Authentication authentication) {
        try {
            Event updated = eventService.updateEvent(id, event, authentication.getName());
            return ResponseEntity.ok(updated);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // DELETE /api/organizer/events/{id}
    @DeleteMapping("/events/{id}")
    public ResponseEntity<?> deleteEvent(@PathVariable Long id, Authentication authentication) {
        try {
            String result = eventService.deleteOwnEvent(id, authentication.getName());
            return ResponseEntity.ok(Map.of("message", result));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // GET /api/organizer/events
    @GetMapping("/events")
    public ResponseEntity<?> getMyEvents(Authentication authentication) {
        try {
            List<Event> events = eventService.getMyEvents(authentication.getName());
            return ResponseEntity.ok(events);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ─── ATTENDEE VIEWS ───────────────────────────────────────────────────────

    // GET /api/organizer/events/{eventId}/attendees
    @GetMapping("/events/{eventId}/attendees")
    public ResponseEntity<?> getAllAttendees(@PathVariable Long eventId, Authentication authentication) {
        try {
            List<Attendee> attendees = eventService.getAllAttendeesForOrganizer(eventId, authentication.getName());
            return ResponseEntity.ok(attendees);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // GET /api/organizer/events/{eventId}/attendees/present
    @GetMapping("/events/{eventId}/attendees/present")
    public ResponseEntity<?> getPresentAttendees(@PathVariable Long eventId, Authentication authentication) {
        try {
            List<Attendee> attendees = eventService.getPresentAttendeesForOrganizer(eventId, authentication.getName());
            return ResponseEntity.ok(attendees);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // GET /api/organizer/events/{eventId}/stats
    @GetMapping("/events/{eventId}/stats")
    public ResponseEntity<?> getAttendanceStats(@PathVariable Long eventId, Authentication authentication) {
        try {
            long count = eventService.getLiveAttendanceCountForOrganizer(eventId, authentication.getName());
            return ResponseEntity.ok(Map.of("presentCount", count));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ─── QR SCAN ─────────────────────────────────────────────────────────────

    // POST /api/organizer/scan-ticket?ticketPayload=TICKET-xxx
    @PostMapping("/scan-ticket")
    public ResponseEntity<String> scanTicket(@RequestParam String ticketPayload, Authentication authentication) {
        try {
            String result = eventService.verifyAndCheckInTicketForOrganizer(ticketPayload, authentication.getName());
            return ResponseEntity.ok(result);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
