import type { AppNotification } from "@/types";
import { apiRequest } from "./http";

export interface NotificationsResponse {
  notifications: AppNotification[];
  unreadCount: number;
}

export async function fetchMyNotifications(): Promise<NotificationsResponse> {
  const res = await apiRequest<NotificationsResponse>("/api/notifications");
  return res.data ?? { notifications: [], unreadCount: 0 };
}

export async function markNotificationRead(id: string): Promise<AppNotification> {
  const res = await apiRequest<AppNotification>(`/api/notifications/${id}/read`, {
    method: "PATCH",
  });
  return res.data!;
}

export async function markAllNotificationsRead(): Promise<void> {
  await apiRequest("/api/notifications/read-all", {
    method: "PATCH",
  });
}
