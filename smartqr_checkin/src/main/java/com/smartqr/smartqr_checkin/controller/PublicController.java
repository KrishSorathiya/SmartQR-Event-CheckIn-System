package com.smartqr.smartqr_checkin.controller;

import com.smartqr.smartqr_checkin.Entity.Attendee;
import com.smartqr.smartqr_checkin.service.EventService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/public")
public class PublicController {

    @Autowired
    private EventService eventService;

    // POST /api/public/events/{eventId}/enroll
    // No authentication required — attendee enrolls and receives QR ticket by email
    @PostMapping("/events/{eventId}/enroll")
    public ResponseEntity<?> enroll(@PathVariable Long eventId, @RequestBody Attendee attendee) {
        try {
            Map<String, String> response = eventService.enrollAttendee(eventId, attendee);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}
