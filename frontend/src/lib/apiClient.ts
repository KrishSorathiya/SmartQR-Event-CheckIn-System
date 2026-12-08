import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { getApiBaseUrl } from '@/lib/env';
import { isJwtExpired } from '@/lib/jwt';
import type { ApiErrorResponse } from '@/types/api';

export const TOKEN_STORAGE_KEY = 'smartqr_jwt_token';
export const AUTH_EXPIRED_EVENT = 'smartqr:auth-expired';

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string): void {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearStoredToken(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
}

export function extractErrorMessage(error: unknown, fallback = 'An unexpected error occurred.'): string {
  if (error instanceof ApiError) {
    return error.message;
  }

  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<ApiErrorResponse | string>;
    if (!axiosError.response) {
      return 'Unable to reach the server. Please verify the Spring Boot backend is running.';
    }

    const { status, data } = axiosError.response;
    if (typeof data === 'string' && data.trim().length > 0) {
      return data.trim();
    }
    if (data && typeof data === 'object') {
      if (typeof data.error === 'string' && data.error.trim().length > 0) {
        return data.error;
      }
      if (typeof data.message === 'string' && data.message.trim().length > 0) {
        return data.message;
      }
    }

    if (status === 401) {
      return 'Authentication required or session expired. Please sign in again.';
    }
    if (status === 403) {
      return 'You do not have permission to perform this action.';
    }
    if (status === 404) {
      return 'Requested resource was not found.';
    }
    return `Request failed with status ${status}.`;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

export const apiClient = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const url = config.url ?? '';
  const isPublicEndpoint = url.startsWith('/api/auth/') || url.startsWith('/api/public/');

  if (!isPublicEndpoint) {
    const token = getStoredToken();
    if (token) {
      if (isJwtExpired(token)) {
        clearStoredToken();
        window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
        return Promise.reject(new ApiError('Your session has expired. Please sign in again.', 401));
      }
      config.headers.set('Authorization', `Bearer ${token}`);
    }
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorResponse | string>) => {
    const status = error.response?.status ?? 0;
    const requestUrl = error.config?.url ?? '';
    const isAuthAttempt = requestUrl.startsWith('/api/auth/');

    // Handle expired / rejected tokens on protected routes
    if (status === 401 && !isAuthAttempt) {
      clearStoredToken();
      window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
    }

    return Promise.reject(new ApiError(extractErrorMessage(error), status, error.response?.data));
  },
);
