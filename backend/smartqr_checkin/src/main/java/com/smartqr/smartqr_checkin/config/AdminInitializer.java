package com.smartqr.smartqr_checkin.config;

import com.smartqr.smartqr_checkin.Entity.User;
import com.smartqr.smartqr_checkin.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class AdminInitializer {

    @Bean
    CommandLineRunner initAdmin(UserRepository userRepository,
                                PasswordEncoder passwordEncoder,
                                @Value("${app.admin.username:}") String adminUsername,
                                @Value("${app.admin.email:}") String adminEmail,
                                @Value("${app.admin.password:}") String adminPassword) {
        return args -> {
            if (adminUsername.isBlank() || adminEmail.isBlank() || adminPassword.isBlank()) {
                System.out.println("Skipping default admin seed: ADMIN_USERNAME, ADMIN_EMAIL, and ADMIN_PASSWORD are not all set.");
                return;
            }

            if (userRepository.findByEmail(adminEmail).isEmpty()
                    && userRepository.findByUsername(adminUsername).isEmpty()) {
                User admin = new User();
                admin.setUsername(adminUsername);
                admin.setEmail(adminEmail);
                admin.setPassword(passwordEncoder.encode(adminPassword));
                admin.setRole("ROLE_ADMIN");

                userRepository.save(admin);
                System.out.println("Default admin account initialized.");
            } else {
                System.out.println("Admin account already exists.");
            }
        };
    }
}
