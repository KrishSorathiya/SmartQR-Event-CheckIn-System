package com.smartqr.smartqr_checkin.controller;

import com.smartqr.smartqr_checkin.dto.AttendeeResponse;
import com.smartqr.smartqr_checkin.dto.EventResponse;
import com.smartqr.smartqr_checkin.dto.UserResponse;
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

    @GetMapping("/organizers")
    public ResponseEntity<List<UserResponse>> getAllOrganizers() {
        return ResponseEntity.ok(eventService.getAllOrganizers());
    }

    @DeleteMapping("/organizers/{id}")
    public ResponseEntity<Map<String, String>> deleteOrganizer(@PathVariable Long id) {
        return ResponseEntity.ok(Map.of("message", eventService.deleteOrganizer(id)));
    }

    // ─── EVENT MANAGEMENT ─────────────────────────────────────────────────────

    @GetMapping("/events")
    public ResponseEntity<List<EventResponse>> getAllEvents() {
        return ResponseEntity.ok(eventService.getAllEvents());
    }

    @GetMapping("/events/organizer/{id}")
    public ResponseEntity<List<EventResponse>> getEventsByOrganizer(@PathVariable Long id) {
        return ResponseEntity.ok(eventService.getEventsByOrganizer(id));
    }

    @DeleteMapping("/events/{id}")
    public ResponseEntity<Map<String, String>> deleteEvent(@PathVariable Long id) {
        return ResponseEntity.ok(Map.of("message", eventService.adminDeleteEvent(id)));
    }

    // ─── ATTENDEE VIEWS ───────────────────────────────────────────────────────

    @GetMapping("/events/{eventId}/attendees")
    public ResponseEntity<List<AttendeeResponse>> getAllAttendees(@PathVariable Long eventId) {
        return ResponseEntity.ok(eventService.getAllAttendees(eventId));
    }

    @GetMapping("/events/{eventId}/attendees/present")
    public ResponseEntity<List<AttendeeResponse>> getPresentAttendees(@PathVariable Long eventId) {
        return ResponseEntity.ok(eventService.getPresentAttendees(eventId));
    }

    @GetMapping("/events/{eventId}/stats")
    public ResponseEntity<Map<String, Long>> getAttendanceStats(@PathVariable Long eventId) {
        return ResponseEntity.ok(Map.of("presentCount", eventService.getLiveAttendanceCount(eventId)));
    }
}
