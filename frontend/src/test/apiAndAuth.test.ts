import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient, clearStoredToken, getStoredToken, setStoredToken } from '@/lib/apiClient';
import { isJwtExpired, parseJwtClaims } from '@/lib/jwt';
import { getSafeExternalUrl, neutralizeCsvCell } from '@/lib/format';
import { authService } from '@/services/authService';
import { organizerService } from '@/services/organizerService';
import { adminService } from '@/services/adminService';
import { publicService } from '@/services/publicService';

function makeToken(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.signature`;
}

describe('JWT helpers', () => {
  it('parses subject and expiration from a valid JWT', () => {
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const token = makeToken({ sub: 'krish_org', exp });
    const claims = parseJwtClaims(token);

    expect(claims?.sub).toBe('krish_org');
    expect(claims?.exp).toBe(exp);
    expect(isJwtExpired(token)).toBe(false);
  });

  it('detects expired tokens', () => {
    const exp = Math.floor(Date.now() / 1000) - 60;
    const token = makeToken({ sub: 'krish_org', exp });
    expect(isJwtExpired(token)).toBe(true);
  });

  it('handles malformed tokens safely and fails closed when exp is missing', () => {
    expect(parseJwtClaims('not-a-jwt')).toBeNull();
    expect(isJwtExpired('not-a-jwt')).toBe(true);
    const noExpToken = makeToken({ sub: 'krish_org' });
    expect(isJwtExpired(noExpToken)).toBe(true);
  });
});

describe('Security format helpers', () => {
  it('validates external redirect URLs safely', () => {
    expect(getSafeExternalUrl('https://chat.whatsapp.com/example')).toBe(
      'https://chat.whatsapp.com/example',
    );
    expect(getSafeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(getSafeExternalUrl('https://user:pass@example.com/path')).toBeNull();
    expect(getSafeExternalUrl('ftp://example.com')).toBeNull();
  });

  it('neutralizes CSV formula injection characters', () => {
    expect(neutralizeCsvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(neutralizeCsvCell('+cmd|calc')).toBe("'+cmd|calc");
    expect(neutralizeCsvCell('-1+1')).toBe("'-1+1");
    expect(neutralizeCsvCell('@HYPERLINK("https://evil")')).toBe("'@HYPERLINK(\"https://evil\")");
    expect(neutralizeCsvCell('Alice Smith')).toBe('Alice Smith');
  });
});

describe('authService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    clearStoredToken();
  });

  it('returns success message when backend registers organizer', async () => {
    const postSpy = vi
      .spyOn(apiClient, 'post')
      .mockResolvedValue({ data: 'Organizer Registered Successfully!' });

    const msg = await authService.registerOrganizer({
      username: 'krish_org',
      email: 'krish@example.com',
      password: 'password123',
    });

    expect(postSpy).toHaveBeenCalledWith(
      '/api/auth/register',
      {
        username: 'krish_org',
        email: 'krish@example.com',
        password: 'password123',
      },
      { responseType: 'text' },
    );
    expect(msg).toBe('Organizer Registered Successfully!');
  });

  it('throws ApiError when backend returns plain-text duplicate username on 200 OK', async () => {
    vi.spyOn(apiClient, 'post').mockResolvedValue({ data: 'Username Already Exists!' });

    await expect(
      authService.registerOrganizer({
        username: 'krish_org',
        email: 'krish@example.com',
        password: 'password123',
      }),
    ).rejects.toThrow('Username Already Exists!');
  });

  it('logs in with plain-text JWT and resolves ROLE_ORGANIZER via /api/organizer/profile', async () => {
    const token = makeToken({
      sub: 'krish_org',
      exp: Math.floor(Date.now() / 1000) + 3600,
    });

    vi.spyOn(apiClient, 'post').mockResolvedValue({ data: token });
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: {
        id: 2,
        username: 'krish_org',
        email: 'krish@example.com',
        role: 'ROLE_ORGANIZER',
      },
    });

    const session = await authService.login({ username: 'krish_org', password: 'password123' });

    expect(session.role).toBe('ROLE_ORGANIZER');
    expect(session.username).toBe('krish_org');
    expect(getStoredToken()).toBe(token);
  });

  it('falls back to /api/admin/organizers when /api/organizer/profile returns 403', async () => {
    const token = makeToken({
      sub: 'Admin',
      exp: Math.floor(Date.now() / 1000) + 3600,
    });

    const { ApiError } = await import('@/lib/apiClient');
    vi.spyOn(apiClient, 'post').mockResolvedValue({ data: token });
    vi.spyOn(apiClient, 'get')
      .mockRejectedValueOnce(new ApiError('Forbidden', 403))
      .mockResolvedValueOnce({ data: [] });

    const session = await authService.login({ username: 'Admin', password: 'admin123' });

    expect(session.role).toBe('ROLE_ADMIN');
    expect(session.username).toBe('Admin');
  });

  it('rejects expired stored token before sending protected requests', async () => {
    const expired = makeToken({
      sub: 'krish_org',
      exp: Math.floor(Date.now() / 1000) - 10,
    });
    setStoredToken(expired);

    await expect(authService.resolveSession(expired)).rejects.toThrow(/Session expired/i);
  });
});

describe('Domain API services', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('calls organizer scan-ticket with JSON body and text responseType', async () => {
    const postSpy = vi
      .spyOn(apiClient, 'post')
      .mockResolvedValue({ data: 'Access Granted: Krish Sorathiya' });

    const res = await organizerService.scanTicket('TICKET-ABC');
    expect(postSpy).toHaveBeenCalledWith(
      '/api/organizer/scan-ticket',
      { ticketPayload: 'TICKET-ABC' },
      { responseType: 'text' },
    );
    expect(res).toBe('Access Granted: Krish Sorathiya');
  });

  it('calls admin event endpoints with exact routes', async () => {
    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] });
    await adminService.getEventsByOrganizer(5);
    expect(getSpy).toHaveBeenCalledWith('/api/admin/events/organizer/5');

    const delSpy = vi.spyOn(apiClient, 'delete').mockResolvedValue({
      data: { message: 'Organizer and all associated events deleted successfully.' },
    });
    const deleted = await adminService.deleteOrganizer(5);
    expect(delSpy).toHaveBeenCalledWith('/api/admin/organizers/5');
    expect(deleted.message).toContain('deleted');
  });

  it('calls public enroll endpoint with exact payload', async () => {
    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { message: 'Enrollment successful!', ticketPayload: 'TICKET-1' },
    });
    const out = await publicService.enrollAttendee(3, {
      fullName: 'Test User',
      email: 'test@example.com',
    });
    expect(postSpy).toHaveBeenCalledWith('/api/public/events/3/enroll', {
      fullName: 'Test User',
      email: 'test@example.com',
    });
    expect(out.ticketPayload).toBe('TICKET-1');
  });
});
