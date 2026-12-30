export type UserRole = 'ROLE_ADMIN' | 'ROLE_ORGANIZER';

/**
 * Matches com.smartqr.smartqr_checkin.dto.UserResponse
 */
export interface UserProfile {
  id: number;
  username: string;
  email: string;
  role: string;
  createdAt?: string | null;
  updatedAt?: string | null;
}

/**
 * Matches com.smartqr.smartqr_checkin.dto.OrganizerSummaryResponse
 */
export interface OrganizerSummary {
  id: number;
  username: string;
}

/**
 * Matches com.smartqr.smartqr_checkin.dto.EventResponse
 */
export interface EventItem {
  id: number;
  title: string;
  description?: string | null;
  venue: string;
  eventDate: string;
  registrationUrl?: string | null;
  redirectUrl?: string | null;
  organizer?: OrganizerSummary | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

/**
 * Payload accepted by POST /api/organizer/events and PUT /api/organizer/events/{id}
 */
export interface EventPayload {
  title: string;
  description?: string;
  venue: string;
  eventDate: string;
  redirectUrl?: string;
}

/**
 * Matches com.smartqr.smartqr_checkin.Entity.Attendee
 * Note: Jackson serializes Java `boolean isPresent` as `"present"`.
 */
export interface AttendeeItem {
  id: number;
  fullName: string;
  email: string;
  ticketPayload: string;
  present?: boolean;
  isPresent?: boolean;
  checkInTime?: string | null;
  enrolledAt?: string | null;
}

export interface AttendanceStatsResponse {
  presentCount: number;
}

export interface EnrollPayload {
  fullName: string;
  email: string;
}

export interface EnrollResponse {
  message: string;
  ticketPayload?: string;
  redirectUrl?: string;
}

export interface LoginPayload {
  username: string;
  password: string;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
}

export interface ApiMessageResponse {
  message: string;
}

export interface ApiErrorResponse {
  error?: string;
  message?: string;
}

export function isAttendeePresent(attendee: AttendeeItem): boolean {
  return Boolean(attendee.present ?? attendee.isPresent ?? false);
}
