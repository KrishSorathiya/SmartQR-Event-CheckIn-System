package com.smartqr.smartqr_checkin.service;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.WriterException;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

import java.io.ByteArrayOutputStream;
import java.io.IOException;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);
    private static final int QR_SIZE_PX = 300;
    private static final String QR_CONTENT_ID = "ticket-qr";

    @Autowired
    private JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${app.mail.from:}")
    private String fromEmail;

    /**
     * Generates the QR code locally with ZXing and sends it as an inline MIME attachment
     * so secret ticket payloads are never sent to external third-party services.
     */
    @Async
    public void sendTicketEmail(String toEmail, String name, String eventTitle, String ticketPayload) {
        if (mailUsername == null || mailUsername.isBlank()) {
            log.warn("Skipping ticket email: SMTP credentials are not configured.");
            return;
        }

        String senderAddress = (fromEmail != null && !fromEmail.isBlank()) ? fromEmail : mailUsername;
        String cleanSubjectTitle = stripHeaderControlChars(eventTitle);

        try {
            byte[] qrPngBytes = generateQrPng(ticketPayload);

            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setTo(toEmail);
            helper.setFrom(senderAddress);
            helper.setSubject("Your Entry Ticket: " + cleanSubjectTitle);

            String safeEventTitle = HtmlUtils.htmlEscape(eventTitle);
            String safeName = HtmlUtils.htmlEscape(name);
            String safeTicketPayload = HtmlUtils.htmlEscape(ticketPayload);

            String htmlBody = """
                <div style="font-family: 'Segoe UI', Arial, sans-serif; background-color: #f4f7f6; padding: 40px 20px; text-align: center;">
                    <div style="max-width: 500px; margin: auto; background: #ffffff; padding: 40px 30px; border-radius: 16px; box-shadow: 0 10px 25px rgba(0,0,0,0.05);">
                        <h2 style="color: #2c3e50; margin-bottom: 5px; font-size: 24px;">Your Entry Ticket</h2>
                        <h3 style="color: #3498db; margin-top: 0; font-size: 20px; font-weight: 600;">%s</h3>
                        <hr style="border: none; border-top: 2px dashed #eee; margin: 25px 0;">
                        <p style="color: #555; font-size: 16px; text-align: left;">Hello <strong>%s</strong>,</p>
                        <p style="color: #555; font-size: 16px; text-align: left; line-height: 1.5;">
                            Your registration is confirmed! Please present the QR code below at the venue entrance to check in.
                        </p>
                        <div style="margin: 35px 0;">
                            <img src="cid:%s" alt="Ticket QR Code" style="border: 4px solid #3498db; border-radius: 12px; padding: 15px; width: 200px; height: 200px; background: white;">
                        </div>
                        <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
                            <p style="margin: 0; color: #7f8c8d; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Ticket ID</p>
                            <p style="margin: 5px 0 0 0; color: #2c3e50; font-size: 18px; font-weight: bold; letter-spacing: 2px;">%s</p>
                        </div>
                        <p style="color: #999; font-size: 13px; margin-top: 30px; line-height: 1.5;">
                            Keep this email safe. Do not share your QR code with others, as it can only be scanned once.
                            <br><br>
                            See you at the event!
                        </p>
                    </div>
                </div>
                """.formatted(safeEventTitle, safeName, QR_CONTENT_ID, safeTicketPayload);

            helper.setText(htmlBody, true);
            helper.addInline(QR_CONTENT_ID, new ByteArrayResource(qrPngBytes), "image/png");
            mailSender.send(message);
            log.info("Ticket email sent successfully.");

        } catch (MessagingException | WriterException | IOException e) {
            log.error("Failed to send ticket email: {}", e.getMessage());
        }
    }

    private byte[] generateQrPng(String payload) throws WriterException, IOException {
        QRCodeWriter qrCodeWriter = new QRCodeWriter();
        BitMatrix bitMatrix = qrCodeWriter.encode(payload, BarcodeFormat.QR_CODE, QR_SIZE_PX, QR_SIZE_PX);
        ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
        MatrixToImageWriter.writeToStream(bitMatrix, "PNG", outputStream);
        return outputStream.toByteArray();
    }

    private String stripHeaderControlChars(String value) {
        if (value == null) {
            return "";
        }
        return value.replaceAll("[\\r\\n]+", " ").trim();
    }
}
