import { asyncHandler } from '../middlewares/asyncHandler.js';
import * as notificationService from '../services/notification.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const items = await notificationService.listNotifications(req.query);
  return sendSuccess(res, items);
});

export const markAsRead = asyncHandler(async (req, res) => {
  const item = await notificationService.markNotificationRead(req.params.id);
  return sendSuccess(res, item);
});

export const markAllAsRead = asyncHandler(async (_req, res) => {
  const result = await notificationService.markAllNotificationsRead();
  return sendSuccess(res, result);
});
