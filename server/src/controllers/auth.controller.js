import { asyncHandler } from '../middlewares/asyncHandler.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import {
  REFRESH_COOKIE_NAME,
  getAdminProfile,
  getRefreshCookieOptions,
  loginAdmin,
  logoutAdminSession,
  requestPasswordReset,
  resetPasswordWithToken,
  rotateRefreshToken,
} from '../services/auth.service.js';

export const login = asyncHandler(async (req, res) => {
  const { accessToken, refreshToken, admin } = await loginAdmin(req.body);
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions(true));
  return sendSuccess(res, { accessToken, admin });
});

export const refresh = asyncHandler(async (req, res) => {
  const incomingToken = req.cookies?.[REFRESH_COOKIE_NAME];
  try {
    const { accessToken, refreshToken, admin } = await rotateRefreshToken(incomingToken);
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions(true));
    return sendSuccess(res, { accessToken, admin });
  } catch (err) {
    res.clearCookie(REFRESH_COOKIE_NAME, getRefreshCookieOptions(false));
    throw err;
  }
});

export const logout = asyncHandler(async (req, res) => {
  const incomingToken = req.cookies?.[REFRESH_COOKIE_NAME];
  await logoutAdminSession(incomingToken, req.admin?.id);
  res.clearCookie(REFRESH_COOKIE_NAME, getRefreshCookieOptions(false));
  return sendSuccess(res, { message: 'Logged out successfully' });
});

export const me = asyncHandler(async (req, res) => {
  const admin = await getAdminProfile(req.admin.id);
  return sendSuccess(res, admin);
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await requestPasswordReset(req.body);
  return sendSuccess(res, result);
});

export const resetPassword = asyncHandler(async (req, res) => {
  const result = await resetPasswordWithToken(req.body, req.ip);
  res.clearCookie(REFRESH_COOKIE_NAME, getRefreshCookieOptions(false));
  return sendSuccess(res, result);
});
