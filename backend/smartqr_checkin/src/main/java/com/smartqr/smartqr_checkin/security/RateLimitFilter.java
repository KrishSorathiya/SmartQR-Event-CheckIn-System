package com.smartqr.smartqr_checkin.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Iterator;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Lightweight fixed-window in-memory rate limiter for auth, enrollment, and scan endpoints.
 * For multi-instance deployments, enforce equivalent limits at the reverse proxy/WAF or via Redis.
 */
public class RateLimitFilter extends OncePerRequestFilter {

    private static final long WINDOW_MS = 60_000L;
    private static final int MAX_TRACKED_KEYS = 10_000;

    private final boolean enabled;
    private final ConcurrentHashMap<String, WindowCounter> counters = new ConcurrentHashMap<>();
    private volatile long lastCleanupMs = System.currentTimeMillis();

    public RateLimitFilter(boolean enabled) {
        this.enabled = enabled;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        if (!enabled) {
            chain.doFilter(request, response);
            return;
        }

        Rule rule = resolveRule(request.getMethod(), request.getRequestURI());
        if (rule == null) {
            chain.doFilter(request, response);
            return;
        }

        long now = System.currentTimeMillis();
        cleanupIfNeeded(now);

        String clientIp = request.getRemoteAddr() != null ? request.getRemoteAddr() : "unknown";
        String key = rule.bucket() + ":" + clientIp;

        WindowCounter counter = counters.compute(key, (k, existing) -> {
            if (existing == null || now - existing.windowStartMs >= WINDOW_MS) {
                return new WindowCounter(now);
            }
            return existing;
        });

        if (counter.count.incrementAndGet() > rule.maxPerMinute()) {
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.setHeader("Retry-After", "60");
            response.getWriter().write("{\"error\":\"Too many requests. Please try again later.\"}");
            return;
        }

        chain.doFilter(request, response);
    }

    private Rule resolveRule(String method, String uri) {
        if (!"POST".equalsIgnoreCase(method) || uri == null) {
            return null;
        }
        if (uri.equals("/api/auth/login")) {
            return new Rule("login", 10);
        }
        if (uri.equals("/api/auth/register")) {
            return new Rule("register", 5);
        }
        if (uri.startsWith("/api/public/events/") && uri.endsWith("/enroll")) {
            return new Rule("enroll", 10);
        }
        if (uri.equals("/api/organizer/scan-ticket")) {
            return new Rule("scan", 120);
        }
        return null;
    }

    private void cleanupIfNeeded(long now) {
        if (now - lastCleanupMs < WINDOW_MS && counters.size() < MAX_TRACKED_KEYS) {
            return;
        }
        lastCleanupMs = now;
        Iterator<Map.Entry<String, WindowCounter>> it = counters.entrySet().iterator();
        while (it.hasNext()) {
            Map.Entry<String, WindowCounter> entry = it.next();
            if (now - entry.getValue().windowStartMs >= WINDOW_MS) {
                it.remove();
            }
        }
    }

    private record Rule(String bucket, int maxPerMinute) {
    }

    private static final class WindowCounter {
        private final long windowStartMs;
        private final AtomicInteger count = new AtomicInteger(0);

        private WindowCounter(long windowStartMs) {
            this.windowStartMs = windowStartMs;
        }
    }
}
