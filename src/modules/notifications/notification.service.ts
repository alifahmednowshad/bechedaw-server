import { NotificationModel } from "./notification.model";

export async function notify(
  userId: unknown,
  title: string,
  message: string,
  link?: string,
) {
  try {
    await NotificationModel.create({ userId, title, message, link });
  } catch (e) {
    console.error("Notification failed:", e);
  }
}
