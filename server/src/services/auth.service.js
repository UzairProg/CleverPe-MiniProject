import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Admin } from '../models/Admin.model.js';
import { ApiError } from '../utils/ApiError.js';
import { recordAudit } from './audit.service.js';

const REFRESH_COOKIE_NAME = 'refreshToken';
const REFRESH_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;
const BCRYPT_ROUNDS = 12;

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function getRefreshCookieOptions(includeMaxAge = true) {
  const isProd = env.NODE_ENV === 'production';
  const options = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/api/auth',
  };
  if (includeMaxAge) {
    options.maxAge = REFRESH_COOKIE_MAX_AGE_MS;
  }
  return options;
}

export { REFRESH_COOKIE_NAME };

function issueTokens(admin) {
  const accessToken = jwt.sign(
    {
      sub: String(admin._id),
      email: admin.email,
      role: admin.role,
      type: 'access',
    },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN }
  );

  const refreshToken = jwt.sign(
    {
      sub: String(admin._id),
      jti: crypto.randomUUID(),
      type: 'refresh',
    },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.JWT_REFRESH_EXPIRES_IN }
  );

  return { accessToken, refreshToken };
}

export async function loginAdmin({ email, password }) {
  const normalizedEmail = email.toLowerCase().trim();
  const admin = await Admin.findOne({ email: normalizedEmail }).select(
    '+passwordHash +refreshTokenHash'
  );

  if (!admin) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const isValid = await admin.comparePassword(password);
  if (!isValid) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const { accessToken, refreshToken } = issueTokens(admin);
  admin.refreshTokenHash = hashToken(refreshToken);
  admin.lastLoginAt = new Date();
  await admin.save();

  return {
    accessToken,
    refreshToken,
    admin: admin.toJSON(),
  };
}

export async function rotateRefreshToken(incomingRefreshToken) {
  if (!incomingRefreshToken) {
    throw ApiError.unauthorized('Refresh token is missing');
  }

  let payload;
  try {
    payload = jwt.verify(incomingRefreshToken, env.JWT_REFRESH_SECRET);
  } catch {
    throw ApiError.unauthorized('Invalid or expired refresh token');
  }

  if (payload?.type !== 'refresh' || !payload?.sub) {
    throw ApiError.unauthorized('Invalid refresh token payload');
  }

  const admin = await Admin.findById(payload.sub).select('+refreshTokenHash');
  if (!admin) {
    throw ApiError.unauthorized('Admin session not found');
  }

  const incomingHash = hashToken(incomingRefreshToken);

  // Token reuse or revoked session detection
  if (!admin.refreshTokenHash || admin.refreshTokenHash !== incomingHash) {
    if (admin.refreshTokenHash) {
      admin.refreshTokenHash = null;
      await admin.save();
    }
    throw ApiError.unauthorized('Refresh token reuse detected; session revoked');
  }

  const { accessToken, refreshToken } = issueTokens(admin);
  admin.refreshTokenHash = hashToken(refreshToken);
  await admin.save();

  return {
    accessToken,
    refreshToken,
    admin: admin.toJSON(),
  };
}

export async function logoutAdminSession(incomingRefreshToken, adminId) {
  if (adminId) {
    await Admin.findByIdAndUpdate(adminId, { $set: { refreshTokenHash: null } });
    return;
  }

  if (!incomingRefreshToken) return;

  try {
    const payload = jwt.verify(incomingRefreshToken, env.JWT_REFRESH_SECRET);
    if (payload?.sub) {
      await Admin.findByIdAndUpdate(payload.sub, { $set: { refreshTokenHash: null } });
    }
  } catch {
    // Ignore expired or invalid cookie on logout
  }
}

export async function getAdminProfile(adminId) {
  const admin = await Admin.findById(adminId);
  if (!admin) {
    throw ApiError.notFound('Admin not found');
  }
  return admin.toJSON();
}

export async function requestPasswordReset({ email }) {
  const normalizedEmail = email.toLowerCase().trim();
  const admin = await Admin.findOne({ email: normalizedEmail });

  const response = {
    message: 'If an account exists for this email, a password reset link has been sent.',
  };

  if (!admin) {
    return response;
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  admin.resetPasswordTokenHash = hashToken(rawToken);
  admin.resetPasswordExpiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);
  await admin.save();

  const resetUrl = `${env.CLIENT_URL.split(',')[0].trim()}/reset-password?token=${rawToken}`;
  if (env.NODE_ENV === 'development') {
    console.info(`🔐 Password reset link for ${admin.email}: ${resetUrl}`);
  }
  if (env.NODE_ENV !== 'production') {
    response.devResetToken = rawToken;
    response.devResetUrl = resetUrl;
  }

  return response;
}

export async function resetPasswordWithToken({ token, password }, ip = '') {
  const tokenHash = hashToken(token.trim());
  const admin = await Admin.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: new Date() },
  }).select('+passwordHash +resetPasswordTokenHash +resetPasswordExpiresAt +refreshTokenHash');

  if (!admin) {
    throw ApiError.badRequest('This reset link is invalid or expired. Request a new one.');
  }

  admin.passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  admin.resetPasswordTokenHash = null;
  admin.resetPasswordExpiresAt = null;
  admin.refreshTokenHash = null;
  await admin.save();

  await recordAudit({
    admin: { id: String(admin._id), name: admin.name, email: admin.email },
    action: 'update',
    entity: 'Admin',
    entityId: String(admin._id),
    summary: `Reset password for "${admin.email}" via recovery token`,
    ip,
  });

  return { message: 'Password has been reset successfully.' };
}
