import { ApiError, apiClient, clearStoredToken, setStoredToken } from '@/lib/apiClient';
import { isJwtExpired, parseJwtClaims } from '@/lib/jwt';
import type { LoginPayload, RegisterPayload, UserProfile, UserRole } from '@/types/api';

export interface ResolvedSession {
  token: string;
  username: string;
  role: UserRole;
  profile: UserProfile;
}

const REGISTER_SUCCESS_MESSAGE = 'Organizer Registered Successfully!';

export const authService = {
  async login(payload: LoginPayload): Promise<ResolvedSession> {
    const response = await apiClient.post<string>('/api/auth/login', payload, {
      responseType: 'text',
    });

    const token = typeof response.data === 'string' ? response.data.trim() : '';

    if (!token || token.startsWith('Authentication Failed') || token.split('.').length !== 3) {
      throw new ApiError(token || 'Invalid username or password.', 401);
    }

    setStoredToken(token);

    try {
      return await authService.resolveSession(token);
    } catch (error) {
      clearStoredToken();
      throw error;
    }
  },

  async registerOrganizer(payload: RegisterPayload): Promise<string> {
    const response = await apiClient.post<string>('/api/auth/register', payload, {
      responseType: 'text',
    });

    const message = typeof response.data === 'string' ? response.data.trim() : '';

    if (message !== REGISTER_SUCCESS_MESSAGE) {
      throw new ApiError(message || 'Registration failed.', 400);
    }

    return message;
  },

  async logout(token?: string | null): Promise<void> {
    try {
      await apiClient.post(
        '/api/auth/logout',
        null,
        token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
      );
    } catch {
      // Best-effort server-side revocation; local session is always cleared immediately.
    }
  },

  async resolveSession(token: string): Promise<ResolvedSession> {
    if (!token || isJwtExpired(token)) {
      throw new ApiError('Session expired. Please sign in again.', 401);
    }

    const claims = parseJwtClaims(token);
    const subject = claims?.sub ?? '';

    try {
      const profileResponse = await apiClient.get<UserProfile>('/api/organizer/profile', {
        headers: { Authorization: `Bearer ${token}` },
      });

      const user = profileResponse.data;
      return {
        token,
        username: user.username || subject,
        role: 'ROLE_ORGANIZER',
        profile: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
      };
    } catch (orgError) {
      if (orgError instanceof ApiError && orgError.status !== 403) {
        throw orgError;
      }
    }

    try {
      await apiClient.get('/api/admin/organizers', {
        headers: { Authorization: `Bearer ${token}` },
      });

      return {
        token,
        username: subject || 'Admin',
        role: 'ROLE_ADMIN',
        profile: {
          id: 0,
          username: subject || 'Admin',
          email: '',
          role: 'ROLE_ADMIN',
        },
      };
    } catch (adminError) {
      if (adminError instanceof ApiError && adminError.status === 403) {
        throw new ApiError(
          'Your account authenticated, but lacks ROLE_ADMIN or ROLE_ORGANIZER authority on the backend (verify user.role has the ROLE_ prefix).',
          403,
        );
      }
      throw adminError;
    }
  },
};
