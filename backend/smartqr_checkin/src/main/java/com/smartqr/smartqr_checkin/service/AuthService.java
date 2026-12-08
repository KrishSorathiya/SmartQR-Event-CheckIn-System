package com.smartqr.smartqr_checkin.service;

import com.smartqr.smartqr_checkin.Entity.User;
import com.smartqr.smartqr_checkin.repository.UserRepository;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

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
    public String registerOrganizer(User user) {
        String username = user.getUsername() != null ? user.getUsername().trim() : "";
        String email = user.getEmail() != null ? user.getEmail().trim() : "";
        String password = user.getPassword() != null ? user.getPassword() : "";

        if (username.isBlank() || email.isBlank() || password.length() < 6) {
            return "Username, valid email, and password (min 6 characters) are required.";
        }
        if (userRepository.existsByUsername(username)) {
            return "Username Already Exists!";
        }
        if (userRepository.existsByEmail(email)) {
            return "Email Already Registered!";
        }

        user.setId(null);
        user.setUsername(username);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(password));
        user.setRole("ROLE_ORGANIZER");
        userRepository.save(user);
        return "Organizer Registered Successfully!";
    }

    public String login(String username, String password) {
        Authentication authentication = authManager.authenticate(
                new UsernamePasswordAuthenticationToken(username, password)
        );
        if (authentication.isAuthenticated()) {
            return jwtService.generateToken(username);
        }
        return "Authentication Failed: Invalid username or password.";
    }
}
