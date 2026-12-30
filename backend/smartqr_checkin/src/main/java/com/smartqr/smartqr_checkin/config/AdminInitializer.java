package com.smartqr.smartqr_checkin.config;

import com.smartqr.smartqr_checkin.Entity.User;
import com.smartqr.smartqr_checkin.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Locale;

@Configuration
public class AdminInitializer {

    private static final Logger log = LoggerFactory.getLogger(AdminInitializer.class);

    @Bean
    CommandLineRunner initAdmin(UserRepository userRepository,
                                PasswordEncoder passwordEncoder,
                                @Value("${app.admin.username:}") String adminUsername,
                                @Value("${app.admin.email:}") String adminEmail,
                                @Value("${app.admin.password:}") String adminPassword) {
        return args -> {
            if (adminUsername.isBlank() || adminEmail.isBlank() || adminPassword.isBlank()) {
                log.info("Skipping default admin seed: ADMIN_USERNAME, ADMIN_EMAIL, and ADMIN_PASSWORD are not all set.");
                return;
            }

            if (adminPassword.length() < 8 || adminPassword.length() > 72) {
                throw new IllegalStateException("ADMIN_PASSWORD must be between 8 and 72 characters.");
            }
            if (adminPassword.length() < 12) {
                log.warn("ADMIN_PASSWORD is shorter than 12 characters; consider using a stronger passphrase.");
            }

            String normalizedUsername = adminUsername.trim();
            String normalizedEmail = adminEmail.trim().toLowerCase(Locale.ROOT);

            if (userRepository.findByEmail(normalizedEmail).isEmpty()
                    && userRepository.findByUsername(normalizedUsername).isEmpty()) {
                User admin = new User();
                admin.setUsername(normalizedUsername);
                admin.setEmail(normalizedEmail);
                admin.setPassword(passwordEncoder.encode(adminPassword));
                admin.setRole("ROLE_ADMIN");

                userRepository.save(admin);
                log.info("Default admin account initialized.");
            } else {
                log.info("Admin account already exists; skipping seed.");
            }
        };
    }
}
