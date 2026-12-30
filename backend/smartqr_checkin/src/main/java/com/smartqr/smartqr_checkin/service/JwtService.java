package com.smartqr.smartqr_checkin.service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;

@Service
public class JwtService {

    private static final Set<String> KNOWN_PLACEHOLDER_FRAGMENTS = Set.of(
            "replace-with",
            "change-me",
            "changeme",
            "your-super-secret",
            "your-256-bit"
    );

    private final SecretKey signingKey;
    private final long expirationMs;
    private final String issuer;
    private final String audience;

    public JwtService(@Value("${jwt.secret}") String secretKey,
                      @Value("${jwt.expiration-ms:3600000}") long expirationMs,
                      @Value("${jwt.issuer:smartqr-checkin}") String issuer,
                      @Value("${jwt.audience:smartqr-checkin-clients}") String audience) {
        validateSecret(secretKey);
        if (expirationMs <= 0) {
            throw new IllegalStateException("JWT_EXPIRATION_MS must be a positive number.");
        }
        this.signingKey = Keys.hmacShaKeyFor(secretKey.getBytes(StandardCharsets.UTF_8));
        this.expirationMs = expirationMs;
        this.issuer = issuer;
        this.audience = audience;
    }

    private void validateSecret(String secretKey) {
        if (secretKey == null || secretKey.isBlank()) {
            throw new IllegalStateException(
                    "JWT_SECRET must be configured and at least 32 bytes (256 bits) long."
            );
        }
        byte[] keyBytes = secretKey.getBytes(StandardCharsets.UTF_8);
        if (keyBytes.length < 32) {
            throw new IllegalStateException(
                    "JWT_SECRET must be at least 32 bytes (256 bits) long."
            );
        }
        String normalized = secretKey.trim().toLowerCase(Locale.ROOT);
        for (String fragment : KNOWN_PLACEHOLDER_FRAGMENTS) {
            if (normalized.contains(fragment)) {
                throw new IllegalStateException(
                        "JWT_SECRET appears to be a placeholder value. Generate a cryptographically random secret."
                );
            }
        }
        long distinctChars = secretKey.chars().distinct().count();
        if (distinctChars < 10) {
            throw new IllegalStateException(
                    "JWT_SECRET has insufficient entropy. Generate a cryptographically random secret."
            );
        }
    }

    public String generateToken(String username, int tokenVersion) {
        long now = System.currentTimeMillis();
        return Jwts.builder()
                .id(UUID.randomUUID().toString())
                .subject(username)
                .issuer(issuer)
                .audience().add(audience).and()
                .claim("ver", tokenVersion)
                .issuedAt(new Date(now))
                .expiration(new Date(now + expirationMs))
                .signWith(signingKey, Jwts.SIG.HS256)
                .compact();
    }

    public String extractUsername(String token) {
        return extractClaim(token, Claims::getSubject);
    }

    public Integer extractTokenVersion(String token) {
        return extractClaim(token, claims -> claims.get("ver", Integer.class));
    }

    public Date extractExpiration(String token) {
        return extractClaim(token, Claims::getExpiration);
    }

    public <T> T extractClaim(String token, Function<Claims, T> claimsResolver) {
        Claims claims = parseClaims(token);
        return claimsResolver.apply(claims);
    }

    public Claims parseClaims(String token) {
        return Jwts.parser()
                .verifyWith(signingKey)
                .requireIssuer(issuer)
                .requireAudience(audience)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public boolean isTokenValid(String token, String username, int expectedTokenVersion) {
        Claims claims = parseClaims(token);
        String extractedUsername = claims.getSubject();
        Date expiration = claims.getExpiration();
        Integer tokenVersion = claims.get("ver", Integer.class);
        return extractedUsername != null
                && extractedUsername.equals(username)
                && expiration != null
                && expiration.after(new Date())
                && tokenVersion != null
                && tokenVersion == expectedTokenVersion;
    }
}
