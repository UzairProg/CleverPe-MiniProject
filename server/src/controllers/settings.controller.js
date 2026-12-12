import { asyncHandler } from '../middlewares/asyncHandler.js';
import * as settingsService from '../services/settings.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';

export const changePassword = asyncHandler(async (req, res) => {
  const result = await settingsService.changeAdminPassword(req.admin.id, req.body, req.ip);
  return sendSuccess(res, result);
});

export const updateProfile = asyncHandler(async (req, res) => {
  const admin = await settingsService.updateAdminProfile(req.admin.id, req.body, req.ip);
  return sendSuccess(res, admin);
});

export const getNotifications = asyncHandler(async (req, res) => {
  const prefs = await settingsService.getNotificationPreferences(req.admin.id);
  return sendSuccess(res, prefs);
});

export const updateNotifications = asyncHandler(async (req, res) => {
  const prefs = await settingsService.updateNotificationPreferences(req.admin.id, req.body, req.ip);
  return sendSuccess(res, prefs);
});
