package com.smartqr.smartqr_checkin.controller;

import com.smartqr.smartqr_checkin.Entity.Attendee;
import com.smartqr.smartqr_checkin.Entity.Event;
import com.smartqr.smartqr_checkin.Entity.User;
import com.smartqr.smartqr_checkin.service.EventService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    @Autowired
    private EventService eventService;

    // ─── ORGANIZER MANAGEMENT ─────────────────────────────────────────────────

    // GET /api/admin/organizers
    @GetMapping("/organizers")
    public ResponseEntity<?> getAllOrganizers() {
        try {
            List<User> organizers = eventService.getAllOrganizers();
            return ResponseEntity.ok(organizers);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // DELETE /api/admin/organizers/{id}
    @DeleteMapping("/organizers/{id}")
    public ResponseEntity<?> deleteOrganizer(@PathVariable Long id) {
        try {
            String result = eventService.deleteOrganizer(id);
            return ResponseEntity.ok(Map.of("message", result));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ─── EVENT MANAGEMENT ─────────────────────────────────────────────────────

    // GET /api/admin/events
    @GetMapping("/events")
    public ResponseEntity<?> getAllEvents() {
        try {
            List<Event> events = eventService.getAllEvents();
            return ResponseEntity.ok(events);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // GET /api/admin/events/organizer/{id}
    @GetMapping("/events/organizer/{id}")
    public ResponseEntity<?> getEventsByOrganizer(@PathVariable Long id) {
        try {
            List<Event> events = eventService.getEventsByOrganizer(id);
            return ResponseEntity.ok(events);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // DELETE /api/admin/events/{id}
    @DeleteMapping("/events/{id}")
    public ResponseEntity<?> deleteEvent(@PathVariable Long id) {
        try {
            String result = eventService.adminDeleteEvent(id);
            return ResponseEntity.ok(Map.of("message", result));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ─── ATTENDEE VIEWS ───────────────────────────────────────────────────────

    // GET /api/admin/events/{eventId}/attendees
    @GetMapping("/events/{eventId}/attendees")
    public ResponseEntity<?> getAllAttendees(@PathVariable Long eventId) {
        try {
            List<Attendee> attendees = eventService.getAllAttendees(eventId);
            return ResponseEntity.ok(attendees);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // GET /api/admin/events/{eventId}/attendees/present
    @GetMapping("/events/{eventId}/attendees/present")
    public ResponseEntity<?> getPresentAttendees(@PathVariable Long eventId) {
        try {
            List<Attendee> attendees = eventService.getPresentAttendees(eventId);
            return ResponseEntity.ok(attendees);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // GET /api/admin/events/{eventId}/stats
    @GetMapping("/events/{eventId}/stats")
    public ResponseEntity<?> getAttendanceStats(@PathVariable Long eventId) {
        try {
            long count = eventService.getLiveAttendanceCount(eventId);
            return ResponseEntity.ok(Map.of("presentCount", count));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}
