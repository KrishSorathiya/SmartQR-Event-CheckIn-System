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
        if (userRepository.existsByUsername(user.getUsername())) {
            return "Username Already Exists!";
        }
        if (userRepository.existsByEmail(user.getEmail())) {
            return "Email Already Registered!";
        }
        user.setPassword(passwordEncoder.encode(user.getPassword()));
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
