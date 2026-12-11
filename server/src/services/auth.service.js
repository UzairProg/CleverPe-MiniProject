import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Admin } from '../models/Admin.model.js';
import { ApiError } from '../utils/ApiError.js';

const REFRESH_COOKIE_NAME = 'refreshToken';
const REFRESH_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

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
