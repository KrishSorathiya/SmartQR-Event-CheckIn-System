import { apiClient } from '@/lib/apiClient';
import type { EnrollPayload, EnrollResponse } from '@/types/api';

export const publicService = {
  async enrollAttendee(eventId: number, payload: EnrollPayload): Promise<EnrollResponse> {
    const { data } = await apiClient.post<EnrollResponse>(
      `/api/public/events/${eventId}/enroll`,
      payload,
    );
    return data;
  },
};
