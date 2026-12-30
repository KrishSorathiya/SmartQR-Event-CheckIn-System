package com.smartqr.smartqr_checkin.controller;

import com.smartqr.smartqr_checkin.dto.AttendeeResponse;
import com.smartqr.smartqr_checkin.dto.EventRequest;
import com.smartqr.smartqr_checkin.dto.EventResponse;
import com.smartqr.smartqr_checkin.dto.ScanTicketRequest;
import com.smartqr.smartqr_checkin.dto.UserResponse;
import com.smartqr.smartqr_checkin.service.EventService;
import jakarta.validation.Valid;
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

    // ─── PROFILE ─────────────────────────────────────────────────────────────

    @GetMapping("/profile")
    public ResponseEntity<UserResponse> getProfile(Authentication authentication) {
        return ResponseEntity.ok(eventService.getProfile(authentication.getName()));
    }

    // ─── EVENT CRUD ───────────────────────────────────────────────────────────

    @PostMapping("/events")
    public ResponseEntity<EventResponse> createEvent(@Valid @RequestBody EventRequest request,
                                                     Authentication authentication) {
        return ResponseEntity.ok(eventService.createEvent(request, authentication.getName()));
    }

    @PutMapping("/events/{id}")
    public ResponseEntity<EventResponse> updateEvent(@PathVariable Long id,
                                                     @Valid @RequestBody EventRequest request,
                                                     Authentication authentication) {
        return ResponseEntity.ok(eventService.updateEvent(id, request, authentication.getName()));
    }

    @DeleteMapping("/events/{id}")
    public ResponseEntity<Map<String, String>> deleteEvent(@PathVariable Long id,
                                                           Authentication authentication) {
        return ResponseEntity.ok(Map.of("message", eventService.deleteOwnEvent(id, authentication.getName())));
    }

    @GetMapping("/events")
    public ResponseEntity<List<EventResponse>> getMyEvents(Authentication authentication) {
        return ResponseEntity.ok(eventService.getMyEvents(authentication.getName()));
    }

    // ─── ATTENDEE VIEWS ───────────────────────────────────────────────────────

    @GetMapping("/events/{eventId}/attendees")
    public ResponseEntity<List<AttendeeResponse>> getAllAttendees(@PathVariable Long eventId,
                                                                  Authentication authentication) {
        return ResponseEntity.ok(eventService.getAllAttendeesForOrganizer(eventId, authentication.getName()));
    }

    @GetMapping("/events/{eventId}/attendees/present")
    public ResponseEntity<List<AttendeeResponse>> getPresentAttendees(@PathVariable Long eventId,
                                                                      Authentication authentication) {
        return ResponseEntity.ok(eventService.getPresentAttendeesForOrganizer(eventId, authentication.getName()));
    }

    @GetMapping("/events/{eventId}/stats")
    public ResponseEntity<Map<String, Long>> getAttendanceStats(@PathVariable Long eventId,
                                                                Authentication authentication) {
        long count = eventService.getLiveAttendanceCountForOrganizer(eventId, authentication.getName());
        return ResponseEntity.ok(Map.of("presentCount", count));
    }

    // ─── QR SCAN ─────────────────────────────────────────────────────────────

    // POST /api/organizer/scan-ticket — JSON body keeps secret ticket payloads out of URL/proxy logs
    @PostMapping("/scan-ticket")
    public ResponseEntity<String> scanTicket(@Valid @RequestBody ScanTicketRequest request,
                                             Authentication authentication) {
        return ResponseEntity.ok(
                eventService.verifyAndCheckInTicketForOrganizer(request.ticketPayload(), authentication.getName())
        );
    }
}
