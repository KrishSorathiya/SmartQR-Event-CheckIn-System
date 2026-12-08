package com.smartqr.smartqr_checkin.service;

import com.smartqr.smartqr_checkin.Entity.Attendee;
import com.smartqr.smartqr_checkin.Entity.Event;
import com.smartqr.smartqr_checkin.Entity.User;
import com.smartqr.smartqr_checkin.repository.AttendeeRepository;
import com.smartqr.smartqr_checkin.repository.EventRepository;
import com.smartqr.smartqr_checkin.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class EventService {

    @Autowired
    private EventRepository eventRepository;

    @Autowired
    private AttendeeRepository attendeeRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private EmailService emailService;

    @Value("${app.base-url:http://localhost:8080}")
    private String baseUrl;

    private User getOrganizerByUsername(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("Organizer not found."));
    }

    private Event getOwnedEvent(Long eventId, String username) {
        User organizer = getOrganizerByUsername(username);
        return eventRepository.findByIdAndOrganizerId(eventId, organizer.getId())
                .orElseThrow(() -> new RuntimeException("Event not found or you do not own this event."));
    }

    private void validateRedirectUrl(String redirectUrl) {
        if (redirectUrl == null || redirectUrl.isBlank()) {
            return;
        }
        try {
            URI uri = URI.create(redirectUrl.trim());
            String scheme = uri.getScheme();
            if (scheme == null || (!scheme.equalsIgnoreCase("http") && !scheme.equalsIgnoreCase("https"))) {
                throw new RuntimeException("Redirect URL must start with http:// or https://.");
            }
        } catch (IllegalArgumentException e) {
            throw new RuntimeException("Redirect URL is invalid.");
        }
    }

    // ─── ORGANIZER: EVENT CRUD ────────────────────────────────────────────────

    public Event createEvent(Event event, String username) {
        User organizer = getOrganizerByUsername(username);
        validateRedirectUrl(event.getRedirectUrl());

        event.setId(null);
        event.setOrganizer(organizer);

        // Initial save to get the generated ID
        Event savedEvent = eventRepository.save(event);

        // Build the public registration link using the configured base URL
        String normalizedBaseUrl = baseUrl.replaceAll("/+$", "");
        savedEvent.setRegistrationUrl(
                normalizedBaseUrl + "/api/public/events/" + savedEvent.getId() + "/enroll"
        );

        return eventRepository.save(savedEvent);
    }

    public Event updateEvent(Long eventId, Event updatedEvent, String username) {
        Event event = getOwnedEvent(eventId, username);
        validateRedirectUrl(updatedEvent.getRedirectUrl());

        event.setTitle(updatedEvent.getTitle());
        event.setDescription(updatedEvent.getDescription());
        event.setVenue(updatedEvent.getVenue());
        event.setEventDate(updatedEvent.getEventDate());
        event.setRedirectUrl(updatedEvent.getRedirectUrl());

        return eventRepository.save(event);
    }

    public String deleteOwnEvent(Long eventId, String username) {
        Event event = getOwnedEvent(eventId, username);
        eventRepository.delete(event);
        return "Event deleted successfully.";
    }

    public List<Event> getMyEvents(String username) {
        User organizer = getOrganizerByUsername(username);
        return eventRepository.findByOrganizerId(organizer.getId());
    }

    // ─── ORGANIZER: QR SCAN ───────────────────────────────────────────────────

    @Transactional
    public String verifyAndCheckInTicketForOrganizer(String ticketPayload, String username) {
        User organizer = getOrganizerByUsername(username);
        Attendee attendee = attendeeRepository.findByTicketPayload(ticketPayload)
                .orElseThrow(() -> new RuntimeException("Invalid Ticket."));

        if (!attendee.getEvent().getOrganizer().getId().equals(organizer.getId())) {
            throw new RuntimeException("You do not have permission to scan tickets for this event.");
        }

        return markAttendeePresent(attendee);
    }

    @Transactional
    public String verifyAndCheckInTicket(String ticketPayload) {
        Attendee attendee = attendeeRepository.findByTicketPayload(ticketPayload)
                .orElseThrow(() -> new RuntimeException("Invalid Ticket."));
        return markAttendeePresent(attendee);
    }

    private String markAttendeePresent(Attendee attendee) {
        if (attendee.isPresent()) {
            throw new RuntimeException("Ticket already scanned at " + attendee.getCheckInTime());
        }

        attendee.setPresent(true);
        attendee.setCheckInTime(LocalDateTime.now());
        attendeeRepository.save(attendee);

        return "Access Granted: " + attendee.getFullName();
    }

    // ─── ORGANIZER: ATTENDEE VIEWS (SCOPED TO OWNER) ──────────────────────────

    public List<Attendee> getAllAttendeesForOrganizer(Long eventId, String username) {
        getOwnedEvent(eventId, username);
        return attendeeRepository.findByEventId(eventId);
    }

    public List<Attendee> getPresentAttendeesForOrganizer(Long eventId, String username) {
        getOwnedEvent(eventId, username);
        return attendeeRepository.findByEventIdAndIsPresentTrueOrderByCheckInTimeDesc(eventId);
    }

    public long getLiveAttendanceCountForOrganizer(Long eventId, String username) {
        getOwnedEvent(eventId, username);
        return attendeeRepository.countByEventIdAndIsPresentTrue(eventId);
    }

    // ─── ADMIN: ATTENDEE VIEWS ────────────────────────────────────────────────

    public List<Attendee> getAllAttendees(Long eventId) {
        return attendeeRepository.findByEventId(eventId);
    }

    public List<Attendee> getPresentAttendees(Long eventId) {
        return attendeeRepository.findByEventIdAndIsPresentTrueOrderByCheckInTimeDesc(eventId);
    }

    public long getLiveAttendanceCount(Long eventId) {
        return attendeeRepository.countByEventIdAndIsPresentTrue(eventId);
    }

    // ─── PUBLIC: ATTENDEE ENROLLMENT ─────────────────────────────────────────

    @Transactional
    public Map<String, String> enrollAttendee(Long eventId, Attendee attendee) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new RuntimeException("Event not found."));

        String normalizedEmail = attendee.getEmail() != null ? attendee.getEmail().trim() : "";
        String normalizedName = attendee.getFullName() != null ? attendee.getFullName().trim() : "";

        if (normalizedName.isBlank() || normalizedEmail.isBlank()) {
            throw new RuntimeException("Full name and email are required.");
        }

        if (attendeeRepository.existsByEventIdAndEmail(eventId, normalizedEmail)) {
            throw new RuntimeException("This email is already registered for this event.");
        }

        attendee.setId(null);
        attendee.setFullName(normalizedName);
        attendee.setEmail(normalizedEmail);
        attendee.setPresent(false);
        attendee.setCheckInTime(null);
        attendee.setEvent(event);
        attendee.setTicketPayload("TICKET-" + UUID.randomUUID().toString().toUpperCase());

        attendeeRepository.save(attendee);

        // Send QR ticket to attendee via email (async — does not delay response)
        emailService.sendTicketEmail(
                attendee.getEmail(),
                attendee.getFullName(),
                event.getTitle(),
                attendee.getTicketPayload()
        );

        Map<String, String> response = new HashMap<>();
        response.put("message", "Enrollment successful! Check your email for the QR ticket.");
        response.put("ticketPayload", attendee.getTicketPayload());
        if (event.getRedirectUrl() != null && !event.getRedirectUrl().isBlank()) {
            response.put("redirectUrl", event.getRedirectUrl());
        }
        return response;
    }

    // ─── ADMIN: EVENT MANAGEMENT ──────────────────────────────────────────────

    public List<Event> getAllEvents() {
        return eventRepository.findAll();
    }

    public List<Event> getEventsByOrganizer(Long organizerId) {
        return eventRepository.findByOrganizerId(organizerId);
    }

    public String adminDeleteEvent(Long eventId) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new RuntimeException("Event not found."));
        eventRepository.delete(event);
        return "Event deleted successfully.";
    }

    // ─── ADMIN: ORGANIZER MANAGEMENT ─────────────────────────────────────────

    public List<User> getAllOrganizers() {
        return userRepository.findByRole("ROLE_ORGANIZER");
    }

    public String deleteOrganizer(Long organizerId) {
        User user = userRepository.findById(organizerId)
                .orElseThrow(() -> new RuntimeException("Organizer not found."));
        if ("ROLE_ADMIN".equals(user.getRole())) {
            throw new RuntimeException("Admin accounts cannot be deleted via this endpoint.");
        }
        userRepository.delete(user);
        return "Organizer and all associated events deleted successfully.";
    }
}
