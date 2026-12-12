import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Admin } from '../models/Admin.model.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from './asyncHandler.js';

/**
 * Verify Bearer access token and attach authenticated admin to req.admin.
 */
export const requireAuth = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw ApiError.unauthorized('Missing or invalid Authorization header');
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    throw ApiError.unauthorized('Access token is required');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_ACCESS_SECRET);
  } catch {
    throw ApiError.unauthorized('Invalid or expired access token');
  }

  if (payload?.type !== 'access' || !payload?.sub) {
    throw ApiError.unauthorized('Invalid access token payload');
  }

  const admin = await Admin.findById(payload.sub).select(
    'name email phone designation role isActive lastLoginAt'
  );
  if (!admin) {
    throw ApiError.unauthorized('Admin account no longer exists');
  }

  req.admin = {
    id: String(admin._id),
    name: admin.name,
    email: admin.email,
    phone: admin.phone ?? '',
    designation: admin.designation ?? 'Super Admin',
    role: admin.role,
    isActive: admin.isActive !== false,
    lastLoginAt: admin.lastLoginAt,
    lastLogin: admin.lastLoginAt,
  };

  next();
});

/**
 * Restrict route access to specific admin roles.
 */
export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.admin || !allowedRoles.includes(req.admin.role)) {
      return next(ApiError.forbidden('You do not have permission to perform this action'));
    }
    return next();
  };
}
