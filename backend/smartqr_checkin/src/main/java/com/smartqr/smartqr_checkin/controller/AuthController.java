package com.smartqr.smartqr_checkin.controller;

import com.smartqr.smartqr_checkin.dto.LoginRequest;
import com.smartqr.smartqr_checkin.dto.RegisterRequest;
import com.smartqr.smartqr_checkin.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private AuthService authService;

    // POST /api/auth/register — Organizer self-registration
    @PostMapping("/register")
    public ResponseEntity<String> register(@Valid @RequestBody RegisterRequest request) {
        String result = authService.registerOrganizer(request);
        return ResponseEntity.ok(result);
    }

    // POST /api/auth/login — Admin or Organizer login, returns JWT
    @PostMapping("/login")
    public ResponseEntity<String> login(@Valid @RequestBody LoginRequest request) {
        String token = authService.login(request.username(), request.password());
        return ResponseEntity.ok(token);
    }

    // POST /api/auth/logout — Revokes all active JWTs for the current user
    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout(Authentication authentication) {
        if (authentication != null && authentication.getName() != null) {
            authService.revokeTokens(authentication.getName());
        }
        return ResponseEntity.ok(Map.of("message", "Signed out successfully."));
    }
}
