import { apiRequest } from './client'
import type { NotificationInbox } from './contracts'

export const notificationsApi = {
  list: (page = 1, pageSize = 20) => apiRequest<NotificationInbox>(`/api/v1/notifications?page=${page}&pageSize=${pageSize}`),
  markRead: (id: string) => apiRequest<void>(`/api/v1/notifications/${id}/read`, { method: 'POST' }),
  markAllRead: () => apiRequest<void>('/api/v1/notifications/read-all', { method: 'POST' }),
}
