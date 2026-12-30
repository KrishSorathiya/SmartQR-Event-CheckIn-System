package com.smartqr.smartqr_checkin;

import com.smartqr.smartqr_checkin.Entity.User;
import com.smartqr.smartqr_checkin.controller.AdminController;
import com.smartqr.smartqr_checkin.controller.AuthController;
import com.smartqr.smartqr_checkin.controller.OrganizerController;
import com.smartqr.smartqr_checkin.controller.PublicController;
import com.smartqr.smartqr_checkin.exception.GlobalExceptionHandler;
import com.smartqr.smartqr_checkin.repository.UserRepository;
import com.smartqr.smartqr_checkin.security.JwtFilter;
import com.smartqr.smartqr_checkin.security.SecurityConfig;
import com.smartqr.smartqr_checkin.service.AuthService;
import com.smartqr.smartqr_checkin.service.EventService;
import com.smartqr.smartqr_checkin.service.JwtService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Optional;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = {
        AuthController.class,
        AdminController.class,
        OrganizerController.class,
        PublicController.class
})
@Import({
        SecurityConfig.class,
        JwtFilter.class,
        JwtService.class,
        GlobalExceptionHandler.class
})
@TestPropertySource(properties = {
        "jwt.secret=A9x!pQ3mZ7vL2nK8wR5tY1uI6oP4sD0fG2hJ9kL3zX7cV1bN",
        "jwt.expiration-ms=3600000",
        "jwt.issuer=smartqr-test",
        "jwt.audience=smartqr-test-clients",
        "app.rate-limit.enabled=false"
})
class SecurityFilterChainTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private AuthService authService;

    @MockitoBean
    private EventService eventService;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private UserDetailsService userDetailsService;

    @Test
    void healthEndpointIsPublicAndSetsSecurityHeaders() throws Exception {
        mockMvc.perform(get("/api/public/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ok"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("X-Frame-Options", "DENY"))
                .andExpect(header().string("Referrer-Policy", "strict-origin-when-cross-origin"))
                .andExpect(header().string("Content-Security-Policy", containsString("default-src 'none'")))
                .andExpect(header().string("Permissions-Policy", containsString("camera=()")));
    }

    @Test
    void protectedEndpointsRequireAuthenticationIncludingLogout() throws Exception {
        mockMvc.perform(get("/api/admin/organizers"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/organizer/events"))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/auth/logout"))
                .andExpect(status().isForbidden());
    }

    @Test
    void roleBasedAccessControlIsolatesAdminAndOrganizerRoutes() throws Exception {
        User organizer = User.builder()
                .id(1L).username("org1").email("org1@example.com").password("hash")
                .role("ROLE_ORGANIZER").tokenVersion(0).build();
        User admin = User.builder()
                .id(2L).username("admin1").email("admin1@example.com").password("hash")
                .role("ROLE_ADMIN").tokenVersion(0).build();

        when(userRepository.findByUsername("org1")).thenReturn(Optional.of(organizer));
        when(userRepository.findByUsername("admin1")).thenReturn(Optional.of(admin));
        when(eventService.getMyEvents("org1")).thenReturn(List.of());
        when(eventService.getAllOrganizers()).thenReturn(List.of());

        String orgToken = jwtService.generateToken("org1", 0);
        String adminToken = jwtService.generateToken("admin1", 0);

        mockMvc.perform(get("/api/organizer/events")
                        .header("Authorization", "Bearer " + orgToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/admin/organizers")
                        .header("Authorization", "Bearer " + orgToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/organizers")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/organizer/events")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void revokedJwtWithStaleTokenVersionIsRejected() throws Exception {
        User organizer = User.builder()
                .id(1L).username("org1").email("org1@example.com").password("hash")
                .role("ROLE_ORGANIZER").tokenVersion(2).build();
        when(userRepository.findByUsername("org1")).thenReturn(Optional.of(organizer));

        String staleToken = jwtService.generateToken("org1", 1);

        mockMvc.perform(get("/api/organizer/events")
                        .header("Authorization", "Bearer " + staleToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void validationRejectsWeakPasswordAndInvalidEnrollmentEmail() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"alice\",\"email\":\"alice@example.com\",\"password\":\"short\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").exists());

        mockMvc.perform(post("/api/public/events/1/enroll")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Alice\",\"email\":\"not-an-email\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").exists());
    }

    @Test
    void scanTicketRequiresValidJsonBodyAndUnexpectedErrorsAreSanitized() throws Exception {
        User organizer = User.builder()
                .id(1L).username("org1").email("org1@example.com").password("hash")
                .role("ROLE_ORGANIZER").tokenVersion(0).build();
        when(userRepository.findByUsername("org1")).thenReturn(Optional.of(organizer));
        when(eventService.verifyAndCheckInTicketForOrganizer("TICKET-OK", "org1"))
                .thenReturn("Access Granted: Alice");
        when(eventService.getAllOrganizers())
                .thenThrow(new RuntimeException("SQL constraint secret_table_name leaked"));

        String orgToken = jwtService.generateToken("org1", 0);

        mockMvc.perform(post("/api/organizer/scan-ticket")
                        .header("Authorization", "Bearer " + orgToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"ticketPayload\":\"   \"}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/organizer/scan-ticket")
                        .header("Authorization", "Bearer " + orgToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"ticketPayload\":\"TICKET-OK\"}"))
                .andExpect(status().isOk())
                .andExpect(content().string("Access Granted: Alice"));

        User admin = User.builder()
                .id(2L).username("admin1").email("admin1@example.com").password("hash")
                .role("ROLE_ADMIN").tokenVersion(0).build();
        when(userRepository.findByUsername("admin1")).thenReturn(Optional.of(admin));
        String adminToken = jwtService.generateToken("admin1", 0);

        mockMvc.perform(get("/api/admin/organizers")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isInternalServerError())
                .andExpect(content().string(not(containsString("secret_table_name"))))
                .andExpect(jsonPath("$.error").value("An unexpected error occurred."));
    }
}
