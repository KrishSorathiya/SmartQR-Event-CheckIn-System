package com.smartqr.smartqr_checkin.controller;

import com.smartqr.smartqr_checkin.dto.EnrollRequest;
import com.smartqr.smartqr_checkin.service.EventService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/public")
public class PublicController {

    @Autowired
    private EventService eventService;

    // GET /api/public/health — Container / platform liveness check
    @GetMapping("/health")
    public ResponseEntity<Map<String, String>> health() {
        return ResponseEntity.ok(Map.of("status", "ok"));
    }

    // POST /api/public/events/{eventId}/enroll — Public attendee enrollment
    @PostMapping("/events/{eventId}/enroll")
    public ResponseEntity<Map<String, String>> enroll(@PathVariable Long eventId,
                                                      @Valid @RequestBody EnrollRequest request) {
        return ResponseEntity.ok(eventService.enrollAttendee(eventId, request));
    }
}
