package com.smartqr.smartqr_checkin.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

@Service
public class EmailService {

    @Autowired
    private JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${app.mail.from:}")
    private String fromEmail;

    /**
     * Sends the ticket payload via an HTML email with an embedded QR code.
     * The @Async annotation ensures the API response isn't delayed.
     */
    @Async
    public void sendTicketEmail(String toEmail, String name, String eventTitle, String ticketPayload) {
        if (mailUsername == null || mailUsername.isBlank()) {
            System.err.println("Skipping ticket email: SMTP credentials (SPRING_MAIL_USERNAME / SPRING_MAIL_PASSWORD) are not configured.");
            return;
        }

        String senderAddress = (fromEmail != null && !fromEmail.isBlank()) ? fromEmail : mailUsername;
        MimeMessage message = mailSender.createMimeMessage();

        try {
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setTo(toEmail);
            helper.setFrom(senderAddress);
            helper.setSubject("Your Entry Ticket: " + eventTitle);

            String encodedPayload = URLEncoder.encode(ticketPayload, StandardCharsets.UTF_8);
            String qrCodeUrl = "https://quickchart.io/qr?text=" + encodedPayload + "&size=300&margin=2";

            String safeEventTitle = HtmlUtils.htmlEscape(eventTitle);
            String safeName = HtmlUtils.htmlEscape(name);
            String safeTicketPayload = HtmlUtils.htmlEscape(ticketPayload);

            String htmlBody = """
                <div style="font-family: 'Segoe UI', Arial, sans-serif; background-color: #f4f7f6; padding: 40px 20px; text-align: center;">
                    <div style="max-width: 500px; margin: auto; background: #ffffff; padding: 40px 30px; border-radius: 16px; box-shadow: 0 10px 25px rgba(0,0,0,0.05);">
                        
                        <!-- Header -->
                        <h2 style="color: #2c3e50; margin-bottom: 5px; font-size: 24px;">Your Entry Ticket</h2>
                        <h3 style="color: #3498db; margin-top: 0; font-size: 20px; font-weight: 600;">%s</h3>
                        
                        <hr style="border: none; border-top: 2px dashed #eee; margin: 25px 0;">
                        
                        <!-- Greeting -->
                        <p style="color: #555; font-size: 16px; text-align: left;">Hello <strong>%s</strong>,</p>
                        <p style="color: #555; font-size: 16px; text-align: left; line-height: 1.5;">
                            Your registration is confirmed! Please present the QR code below at the venue entrance to check in.
                        </p>
                        
                        <!-- QR Code Area -->
                        <div style="margin: 35px 0;">
                            <img src="%s" alt="Ticket QR Code" style="border: 4px solid #3498db; border-radius: 12px; padding: 15px; width: 200px; height: 200px; background: white;">
                        </div>
                        
                        <!-- Fallback Ticket ID -->
                        <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
                            <p style="margin: 0; color: #7f8c8d; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Ticket ID</p>
                            <p style="margin: 5px 0 0 0; color: #2c3e50; font-size: 18px; font-weight: bold; letter-spacing: 2px;">%s</p>
                        </div>
                        
                        <!-- Footer -->
                        <p style="color: #999; font-size: 13px; margin-top: 30px; line-height: 1.5;">
                            Keep this email safe. Do not share your QR code with others, as it can only be scanned once.
                            <br><br>
                            See you at the event!
                        </p>
                    </div>
                </div>
                """.formatted(safeEventTitle, safeName, qrCodeUrl, safeTicketPayload);

            helper.setText(htmlBody, true);
            mailSender.send(message);
            System.out.println("Ticket email sent for event: " + safeEventTitle);

        } catch (MessagingException e) {
            System.err.println("Failed to send ticket email: " + e.getMessage());
        }
    }
}
