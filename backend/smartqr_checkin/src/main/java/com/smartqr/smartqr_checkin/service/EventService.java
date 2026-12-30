package com.smartqr.smartqr_checkin.service;

import com.smartqr.smartqr_checkin.Entity.Attendee;
import com.smartqr.smartqr_checkin.Entity.Event;
import com.smartqr.smartqr_checkin.Entity.User;
import com.smartqr.smartqr_checkin.dto.AttendeeResponse;
import com.smartqr.smartqr_checkin.dto.EnrollRequest;
import com.smartqr.smartqr_checkin.dto.EventRequest;
import com.smartqr.smartqr_checkin.dto.EventResponse;
import com.smartqr.smartqr_checkin.dto.UserResponse;
import com.smartqr.smartqr_checkin.exception.ApiException;
import com.smartqr.smartqr_checkin.repository.AttendeeRepository;
import com.smartqr.smartqr_checkin.repository.EventRepository;
import com.smartqr.smartqr_checkin.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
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

    // Default false so unverified callers cannot read another person's QR ticket from the HTTP response.
    @Value("${app.enrollment.return-ticket-in-response:false}")
    private boolean returnTicketInResponse;

    private User getOrganizerByUsername(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Organizer not found."));
    }

    private Event getOwnedEvent(Long eventId, String username) {
        User organizer = getOrganizerByUsername(username);
        return eventRepository.findByIdAndOrganizerId(eventId, organizer.getId())
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "Event not found or you do not have permission to access it."
                ));
    }

    private Event requireEvent(Long eventId) {
        return eventRepository.findById(eventId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Event not found."));
    }

    private String normalizeAndValidateRedirectUrl(String redirectUrl) {
        if (redirectUrl == null || redirectUrl.isBlank()) {
            return null;
        }
        String trimmed = redirectUrl.trim();
        try {
            URI uri = URI.create(trimmed);
            String scheme = uri.getScheme();
            String host = uri.getHost();
            if (scheme == null || (!scheme.equalsIgnoreCase("http") && !scheme.equalsIgnoreCase("https"))) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Redirect URL must start with http:// or https://.");
            }
            if (host == null || host.isBlank() || uri.getUserInfo() != null) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Redirect URL is invalid.");
            }
            return trimmed;
        } catch (IllegalArgumentException e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Redirect URL is invalid.");
        }
    }

    // ─── ORGANIZER: PROFILE ──────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public UserResponse getProfile(String username) {
        return UserResponse.from(getOrganizerByUsername(username));
    }

    // ─── ORGANIZER: EVENT CRUD ────────────────────────────────────────────────

    @Transactional
    public EventResponse createEvent(EventRequest request, String username) {
        User organizer = getOrganizerByUsername(username);
        String validatedRedirect = normalizeAndValidateRedirectUrl(request.redirectUrl());

        Event event = new Event();
        event.setTitle(request.title().trim());
        event.setDescription(request.description() != null ? request.description().trim() : null);
        event.setVenue(request.venue().trim());
        event.setEventDate(request.eventDate());
        event.setRedirectUrl(validatedRedirect);
        event.setOrganizer(organizer);

        Event savedEvent = eventRepository.save(event);

        String normalizedBaseUrl = baseUrl.replaceAll("/+$", "");
        savedEvent.setRegistrationUrl(
                normalizedBaseUrl + "/api/public/events/" + savedEvent.getId() + "/enroll"
        );

        return EventResponse.from(eventRepository.save(savedEvent));
    }

    @Transactional
    public EventResponse updateEvent(Long eventId, EventRequest request, String username) {
        Event event = getOwnedEvent(eventId, username);
        String validatedRedirect = normalizeAndValidateRedirectUrl(request.redirectUrl());

        event.setTitle(request.title().trim());
        event.setDescription(request.description() != null ? request.description().trim() : null);
        event.setVenue(request.venue().trim());
        event.setEventDate(request.eventDate());
        event.setRedirectUrl(validatedRedirect);

        return EventResponse.from(eventRepository.save(event));
    }

    @Transactional
    public String deleteOwnEvent(Long eventId, String username) {
        Event event = getOwnedEvent(eventId, username);
        eventRepository.delete(event);
        return "Event deleted successfully.";
    }

    @Transactional(readOnly = true)
    public List<EventResponse> getMyEvents(String username) {
        User organizer = getOrganizerByUsername(username);
        return eventRepository.findByOrganizerId(organizer.getId()).stream()
                .map(EventResponse::from)
                .toList();
    }

    // ─── ORGANIZER: QR SCAN (ATOMIC CHECK-IN) ─────────────────────────────────

    @Transactional
    public String verifyAndCheckInTicketForOrganizer(String ticketPayload, String username) {
        String normalizedPayload = ticketPayload != null ? ticketPayload.trim() : "";
        if (normalizedPayload.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Ticket payload is required.");
        }

        User organizer = getOrganizerByUsername(username);
        Attendee attendee = attendeeRepository.findByTicketPayload(normalizedPayload)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Invalid Ticket."));

        if (!attendee.getEvent().getOrganizer().getId().equals(organizer.getId())) {
            throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    "You do not have permission to scan tickets for this event."
            );
        }

        if (attendee.isPresent()) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "Ticket already scanned at " + attendee.getCheckInTime()
            );
        }

        int updated = attendeeRepository.markPresentIfNotAlready(attendee.getId(), LocalDateTime.now());
        if (updated == 0) {
            throw new ApiException(HttpStatus.CONFLICT, "Ticket has already been scanned.");
        }

        return "Access Granted: " + attendee.getFullName();
    }

    // ─── ORGANIZER: ATTENDEE VIEWS (SCOPED TO OWNER) ──────────────────────────

    @Transactional(readOnly = true)
    public List<AttendeeResponse> getAllAttendeesForOrganizer(Long eventId, String username) {
        getOwnedEvent(eventId, username);
        return attendeeRepository.findByEventId(eventId).stream()
                .map(AttendeeResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AttendeeResponse> getPresentAttendeesForOrganizer(Long eventId, String username) {
        getOwnedEvent(eventId, username);
        return attendeeRepository.findByEventIdAndIsPresentTrueOrderByCheckInTimeDesc(eventId).stream()
                .map(AttendeeResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public long getLiveAttendanceCountForOrganizer(Long eventId, String username) {
        getOwnedEvent(eventId, username);
        return attendeeRepository.countByEventIdAndIsPresentTrue(eventId);
    }

    // ─── ADMIN: ATTENDEE VIEWS ────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<AttendeeResponse> getAllAttendees(Long eventId) {
        requireEvent(eventId);
        return attendeeRepository.findByEventId(eventId).stream()
                .map(AttendeeResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AttendeeResponse> getPresentAttendees(Long eventId) {
        requireEvent(eventId);
        return attendeeRepository.findByEventIdAndIsPresentTrueOrderByCheckInTimeDesc(eventId).stream()
                .map(AttendeeResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public long getLiveAttendanceCount(Long eventId) {
        requireEvent(eventId);
        return attendeeRepository.countByEventIdAndIsPresentTrue(eventId);
    }

    // ─── PUBLIC: ATTENDEE ENROLLMENT ─────────────────────────────────────────

    @Transactional
    public Map<String, String> enrollAttendee(Long eventId, EnrollRequest request) {
        Event event = requireEvent(eventId);

        if (event.getEventDate() != null && event.getEventDate().isBefore(LocalDateTime.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Enrollment is closed for past events.");
        }

        String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);
        String normalizedName = request.fullName().trim();

        if (attendeeRepository.existsByEventIdAndEmail(eventId, normalizedEmail)) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "Unable to complete enrollment. Please check your details or email inbox."
            );
        }

        Attendee attendee = new Attendee();
        attendee.setFullName(normalizedName);
        attendee.setEmail(normalizedEmail);
        attendee.setPresent(false);
        attendee.setCheckInTime(null);
        attendee.setEvent(event);
        attendee.setTicketPayload("TICKET-" + UUID.randomUUID().toString().toUpperCase(Locale.ROOT));

        attendeeRepository.save(attendee);

        emailService.sendTicketEmail(
                attendee.getEmail(),
                attendee.getFullName(),
                event.getTitle(),
                attendee.getTicketPayload()
        );

        Map<String, String> response = new HashMap<>();
        response.put("message", "Enrollment successful! Check your email for the QR ticket.");
        if (returnTicketInResponse) {
            response.put("ticketPayload", attendee.getTicketPayload());
        }
        if (event.getRedirectUrl() != null && !event.getRedirectUrl().isBlank()) {
            response.put("redirectUrl", event.getRedirectUrl());
        }
        return response;
    }

    // ─── ADMIN: EVENT MANAGEMENT ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<EventResponse> getAllEvents() {
        return eventRepository.findAll().stream()
                .map(EventResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<EventResponse> getEventsByOrganizer(Long organizerId) {
        return eventRepository.findByOrganizerId(organizerId).stream()
                .map(EventResponse::from)
                .toList();
    }

    @Transactional
    public String adminDeleteEvent(Long eventId) {
        Event event = requireEvent(eventId);
        eventRepository.delete(event);
        return "Event deleted successfully.";
    }

    // ─── ADMIN: ORGANIZER MANAGEMENT ─────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<UserResponse> getAllOrganizers() {
        return userRepository.findByRole("ROLE_ORGANIZER").stream()
                .map(UserResponse::from)
                .toList();
    }

    @Transactional
    public String deleteOrganizer(Long organizerId) {
        User user = userRepository.findById(organizerId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Organizer not found."));
        if ("ROLE_ADMIN".equals(user.getRole())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Admin accounts cannot be deleted via this endpoint.");
        }
        userRepository.delete(user);
        return "Organizer and all associated events deleted successfully.";
    }
}
