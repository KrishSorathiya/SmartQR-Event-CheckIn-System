import { apiClient } from '@/lib/apiClient';
import type {
  ApiMessageResponse,
  AttendanceStatsResponse,
  AttendeeItem,
  EventItem,
  UserProfile,
} from '@/types/api';

export const adminService = {
  async getAllOrganizers(): Promise<UserProfile[]> {
    const { data } = await apiClient.get<UserProfile[]>('/api/admin/organizers');
    return data.map((org) => ({
      id: org.id,
      username: org.username,
      email: org.email,
      role: org.role,
      createdAt: org.createdAt,
      updatedAt: org.updatedAt,
    }));
  },

  async deleteOrganizer(organizerId: number): Promise<ApiMessageResponse> {
    const { data } = await apiClient.delete<ApiMessageResponse>(
      `/api/admin/organizers/${organizerId}`,
    );
    return data;
  },

  async getAllEvents(): Promise<EventItem[]> {
    const { data } = await apiClient.get<EventItem[]>('/api/admin/events');
    return data;
  },

  async getEventsByOrganizer(organizerId: number): Promise<EventItem[]> {
    const { data } = await apiClient.get<EventItem[]>(
      `/api/admin/events/organizer/${organizerId}`,
    );
    return data;
  },

  async deleteEvent(eventId: number): Promise<ApiMessageResponse> {
    const { data } = await apiClient.delete<ApiMessageResponse>(`/api/admin/events/${eventId}`);
    return data;
  },

  async getEventAttendees(eventId: number): Promise<AttendeeItem[]> {
    const { data } = await apiClient.get<AttendeeItem[]>(
      `/api/admin/events/${eventId}/attendees`,
    );
    return data;
  },

  async getPresentAttendees(eventId: number): Promise<AttendeeItem[]> {
    const { data } = await apiClient.get<AttendeeItem[]>(
      `/api/admin/events/${eventId}/attendees/present`,
    );
    return data;
  },

  async getAttendanceStats(eventId: number): Promise<AttendanceStatsResponse> {
    const { data } = await apiClient.get<AttendanceStatsResponse>(
      `/api/admin/events/${eventId}/stats`,
    );
    return data;
  },
};
