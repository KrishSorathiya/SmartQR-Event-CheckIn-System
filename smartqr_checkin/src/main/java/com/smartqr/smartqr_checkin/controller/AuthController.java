package com.smartqr.smartqr_checkin.controller;

import com.smartqr.smartqr_checkin.Entity.User;
import com.smartqr.smartqr_checkin.service.AuthService;
import org.springframework.beans.factory.annotation.Autowired;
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

    // POST /api/auth/register  — Organizer self-registration
    @PostMapping("/register")
    public String register(@RequestBody User user) {
        return authService.registerOrganizer(user);
    }

    // POST /api/auth/login  — Admin or Organizer login, returns JWT
    @PostMapping("/login")
    public String login(@RequestBody Map<String, String> request) {
        return authService.login(request.get("username"), request.get("password"));
    }
}
