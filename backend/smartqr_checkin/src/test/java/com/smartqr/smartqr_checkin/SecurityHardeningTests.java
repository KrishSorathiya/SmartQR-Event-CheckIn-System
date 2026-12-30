package com.smartqr.smartqr_checkin;

import com.smartqr.smartqr_checkin.Entity.Attendee;
import com.smartqr.smartqr_checkin.Entity.Event;
import com.smartqr.smartqr_checkin.Entity.User;
import com.smartqr.smartqr_checkin.dto.EnrollRequest;
import com.smartqr.smartqr_checkin.dto.EventRequest;
import com.smartqr.smartqr_checkin.exception.ApiException;
import com.smartqr.smartqr_checkin.repository.AttendeeRepository;
import com.smartqr.smartqr_checkin.repository.EventRepository;
import com.smartqr.smartqr_checkin.repository.UserRepository;
import com.smartqr.smartqr_checkin.security.RateLimitFilter;
import com.smartqr.smartqr_checkin.service.EmailService;
import com.smartqr.smartqr_checkin.service.EventService;
import com.smartqr.smartqr_checkin.service.JwtService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SecurityHardeningTests {

    private static final String STRONG_SECRET = "A9x!pQ3mZ7vL2nK8wR5tY1uI6oP4sD0fG2hJ9kL3zX7cV1bN";

    @Mock
    private EventRepository eventRepository;

    @Mock
    private AttendeeRepository attendeeRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private EmailService emailService;

    @InjectMocks
    private EventService eventService;

    @Test
    void jwtServiceRejectsWeakOrPlaceholderSecrets() {
        assertThrows(IllegalStateException.class,
                () -> new JwtService("short-secret", 3600000, "iss", "aud"));
        assertThrows(IllegalStateException.class,
                () -> new JwtService("replace-with-random-64-char-secret", 3600000, "iss", "aud"));
        assertThrows(IllegalStateException.class,
                () -> new JwtService("aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", 3600000, "iss", "aud"));
    }

    @Test
    void jwtServiceEnforcesIssuerAudienceAndTokenVersion() {
        JwtService service = new JwtService(STRONG_SECRET, 3600000, "smartqr-test", "smartqr-clients");
        JwtService otherIssuer = new JwtService(STRONG_SECRET, 3600000, "other-issuer", "smartqr-clients");

        String token = service.generateToken("alice", 2);
        assertTrue(service.isTokenValid(token, "alice", 2));
        assertFalse(service.isTokenValid(token, "alice", 3));
        assertFalse(service.isTokenValid(token, "bob", 2));
        assertThrows(Exception.class, () -> otherIssuer.parseClaims(token));
    }

    @Test
    void rateLimitFilterBlocksExcessLoginAttempts() throws Exception {
        RateLimitFilter filter = new RateLimitFilter(true);
        for (int i = 0; i < 10; i++) {
            MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/auth/login");
            req.setRemoteAddr("203.0.113.10");
            MockHttpServletResponse res = new MockHttpServletResponse();
            filter.doFilter(req, res, new MockFilterChain());
            assertEquals(200, res.getStatus());
        }

        MockHttpServletRequest blockedReq = new MockHttpServletRequest("POST", "/api/auth/login");
        blockedReq.setRemoteAddr("203.0.113.10");
        MockHttpServletResponse blockedRes = new MockHttpServletResponse();
        filter.doFilter(blockedReq, blockedRes, new MockFilterChain());
        assertEquals(429, blockedRes.getStatus());
        assertEquals("60", blockedRes.getHeader("Retry-After"));
    }

    @Test
    void scanTicketBlocksCrossOrganizerAndDoubleCheckInRace() {
        User owner = User.builder().id(1L).username("owner").role("ROLE_ORGANIZER").build();
        User intruder = User.builder().id(2L).username("intruder").role("ROLE_ORGANIZER").build();
        Event event = Event.builder().id(10L).title("Conf").organizer(owner).build();
        Attendee attendee = Attendee.builder()
                .id(100L)
                .event(event)
                .fullName("Guest")
                .email("guest@example.com")
                .ticketPayload("TICKET-1")
                .isPresent(false)
                .build();

        when(userRepository.findByUsername("intruder")).thenReturn(Optional.of(intruder));
        when(userRepository.findByUsername("owner")).thenReturn(Optional.of(owner));
        when(attendeeRepository.findByTicketPayload("TICKET-1")).thenReturn(Optional.of(attendee));

        ApiException forbidden = assertThrows(ApiException.class,
                () -> eventService.verifyAndCheckInTicketForOrganizer("TICKET-1", "intruder"));
        assertEquals(HttpStatus.FORBIDDEN, forbidden.getStatus());

        when(attendeeRepository.markPresentIfNotAlready(eq(100L), any(LocalDateTime.class))).thenReturn(0);
        ApiException conflict = assertThrows(ApiException.class,
                () -> eventService.verifyAndCheckInTicketForOrganizer("TICKET-1", "owner"));
        assertEquals(HttpStatus.CONFLICT, conflict.getStatus());
    }

    @Test
    void enrollRejectsPastEventsAndOmitsTicketPayloadByDefault() {
        ReflectionTestUtils.setField(eventService, "returnTicketInResponse", false);
        Event pastEvent = Event.builder()
                .id(5L)
                .title("Old Event")
                .eventDate(LocalDateTime.now().minusDays(1))
                .build();
        Event futureEvent = Event.builder()
                .id(6L)
                .title("Future Event")
                .eventDate(LocalDateTime.now().plusDays(2))
                .build();

        when(eventRepository.findById(5L)).thenReturn(Optional.of(pastEvent));
        when(eventRepository.findById(6L)).thenReturn(Optional.of(futureEvent));
        when(attendeeRepository.existsByEventIdAndEmail(6L, "user@example.com")).thenReturn(false);

        ApiException closed = assertThrows(ApiException.class,
                () -> eventService.enrollAttendee(5L, new EnrollRequest("Test User", "user@example.com")));
        assertEquals(HttpStatus.BAD_REQUEST, closed.getStatus());

        Map<String, String> response = eventService.enrollAttendee(
                6L, new EnrollRequest("Test User", "USER@EXAMPLE.COM")
        );
        assertFalse(response.containsKey("ticketPayload"));
    }

    @Test
    void createEventRejectsUnsafeRedirectUrls() {
        ReflectionTestUtils.setField(eventService, "baseUrl", "https://api.example.com");
        User owner = User.builder().id(1L).username("owner").role("ROLE_ORGANIZER").build();
        when(userRepository.findByUsername("owner")).thenReturn(Optional.of(owner));

        EventRequest jsScheme = new EventRequest(
                "Demo", null, "Hall", LocalDateTime.now().plusDays(1), "javascript:alert(1)"
        );
        assertThrows(ApiException.class, () -> eventService.createEvent(jsScheme, "owner"));

        EventRequest userInfoUrl = new EventRequest(
                "Demo", null, "Hall", LocalDateTime.now().plusDays(1), "https://trusted.com@evil.com/phish"
        );
        assertThrows(ApiException.class, () -> eventService.createEvent(userInfoUrl, "owner"));
    }
}
