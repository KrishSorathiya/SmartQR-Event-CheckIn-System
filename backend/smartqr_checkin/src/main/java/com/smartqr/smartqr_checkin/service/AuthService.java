package com.smartqr.smartqr_checkin.service;

import com.smartqr.smartqr_checkin.Entity.User;
import com.smartqr.smartqr_checkin.dto.RegisterRequest;
import com.smartqr.smartqr_checkin.exception.ApiException;
import com.smartqr.smartqr_checkin.repository.UserRepository;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Locale;

@Service
public class AuthService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AuthenticationManager authManager;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    @Transactional
    public String registerOrganizer(RegisterRequest request) {
        String username = request.username().trim();
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        String password = request.password();

        if (userRepository.existsByUsername(username) || userRepository.existsByEmail(email)) {
            // Generic message avoids enumerating registered usernames or email addresses.
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "Registration could not be completed with the provided details."
            );
        }

        User user = new User();
        user.setUsername(username);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(password));
        user.setRole("ROLE_ORGANIZER");
        user.setTokenVersion(0);
        userRepository.save(user);
        return "Organizer Registered Successfully!";
    }

    public String login(String username, String password) {
        String normalizedUsername = username.trim();
        Authentication authentication = authManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedUsername, password)
        );
        if (authentication.isAuthenticated()) {
            User user = userRepository.findByUsername(normalizedUsername)
                    .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Authentication failed."));
            return jwtService.generateToken(user.getUsername(), user.getTokenVersion());
        }
        throw new ApiException(HttpStatus.UNAUTHORIZED, "Authentication failed.");
    }

    @Transactional
    public void revokeTokens(String username) {
        userRepository.findByUsername(username).ifPresent(user -> {
            user.setTokenVersion(user.getTokenVersion() + 1);
            userRepository.save(user);
        });
    }
}
