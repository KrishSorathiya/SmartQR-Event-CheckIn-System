import { apiClient } from '@/lib/apiClient';
import type {
  ApiMessageResponse,
  AttendanceStatsResponse,
  AttendeeItem,
  EventItem,
  EventPayload,
  UserProfile,
} from '@/types/api';

export const organizerService = {
  async getProfile(): Promise<UserProfile> {
    const { data } = await apiClient.get<UserProfile>('/api/organizer/profile');
    return {
      id: data.id,
      username: data.username,
      email: data.email,
      role: data.role,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    };
  },

  async getMyEvents(): Promise<EventItem[]> {
    const { data } = await apiClient.get<EventItem[]>('/api/organizer/events');
    return data;
  },

  async createEvent(payload: EventPayload): Promise<EventItem> {
    const { data } = await apiClient.post<EventItem>('/api/organizer/events', payload);
    return data;
  },

  async updateEvent(eventId: number, payload: EventPayload): Promise<EventItem> {
    const { data } = await apiClient.put<EventItem>(`/api/organizer/events/${eventId}`, payload);
    return data;
  },

  async deleteEvent(eventId: number): Promise<ApiMessageResponse> {
    const { data } = await apiClient.delete<ApiMessageResponse>(`/api/organizer/events/${eventId}`);
    return data;
  },

  async getEventAttendees(eventId: number): Promise<AttendeeItem[]> {
    const { data } = await apiClient.get<AttendeeItem[]>(
      `/api/organizer/events/${eventId}/attendees`,
    );
    return data;
  },

  async getPresentAttendees(eventId: number): Promise<AttendeeItem[]> {
    const { data } = await apiClient.get<AttendeeItem[]>(
      `/api/organizer/events/${eventId}/attendees/present`,
    );
    return data;
  },

  async getAttendanceStats(eventId: number): Promise<AttendanceStatsResponse> {
    const { data } = await apiClient.get<AttendanceStatsResponse>(
      `/api/organizer/events/${eventId}/stats`,
    );
    return data;
  },

  async scanTicket(ticketPayload: string): Promise<string> {
    const { data } = await apiClient.post<string>('/api/organizer/scan-ticket', null, {
      params: { ticketPayload },
      responseType: 'text',
    });
    return data;
  },
};
