import api from "../../lib/api";
import type { AppNotification } from "../../types/notification";
import type { Pagination } from "../../types/pagination";

interface NotificationListResponse {
  success: boolean;
  data: AppNotification[];
  pagination: Pagination;
  unreadCount: number;
}

export async function getNotifications(limit = 10) {
  const response = await api.get<NotificationListResponse>("/notifications", { params: { limit } });

  return { data: response.data.data, unreadCount: response.data.unreadCount };
}

export async function getUnreadCount(): Promise<number> {
  const response = await api.get<{ success: boolean; unreadCount: number }>("/notifications/unread-count");

  return response.data.unreadCount;
}

export async function markNotificationRead(id: string): Promise<void> {
  await api.patch(`/notifications/${id}/read`);
}

export async function markAllNotificationsRead(): Promise<void> {
  await api.post("/notifications/read-all");
}
