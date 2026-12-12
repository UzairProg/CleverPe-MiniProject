import bcrypt from 'bcryptjs';
import { Admin } from '../models/Admin.model.js';
import { ApiError } from '../utils/ApiError.js';
import { computeDiff } from '../utils/queryHelpers.js';
import { recordAudit } from './audit.service.js';

const BCRYPT_ROUNDS = 12;

export async function changeAdminPassword(adminId, { currentPassword, newPassword }, ip = '') {
  const admin = await Admin.findById(adminId).select('+passwordHash');
  if (!admin) {
    throw ApiError.notFound('Admin account not found');
  }

  const isMatch = await admin.comparePassword(currentPassword);
  if (!isMatch) {
    throw ApiError.badRequest('Current password is incorrect.');
  }

  admin.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await admin.save();

  await recordAudit({
    admin: { id: String(admin._id), name: admin.name, email: admin.email },
    action: 'update',
    entity: 'Admin',
    entityId: String(admin._id),
    summary: `Updated password for "${admin.email}"`,
    ip,
  });

  return { message: 'Password updated.' };
}

export async function updateAdminProfile(adminId, payload, ip = '') {
  const admin = await Admin.findById(adminId);
  if (!admin) {
    throw ApiError.notFound('Admin account not found');
  }

  const before = admin.toObject();
  const updates = {};

  if (payload.name !== undefined) updates.name = payload.name;
  if (payload.email !== undefined) {
    const normalizedEmail = payload.email.toLowerCase().trim();
    if (normalizedEmail !== admin.email) {
      const existing = await Admin.exists({ email: normalizedEmail, _id: { $ne: admin._id } });
      if (existing) {
        throw ApiError.conflict('An admin with this email already exists');
      }
    }
    updates.email = normalizedEmail;
  }
  if (payload.phone !== undefined) updates.phone = payload.phone;
  if (payload.designation !== undefined) updates.designation = payload.designation;

  Object.assign(admin, updates);
  await admin.save();

  const changes = computeDiff(before, admin.toObject(), Object.keys(updates));
  await recordAudit({
    admin: { id: String(admin._id), name: admin.name, email: admin.email },
    action: 'update',
    entity: 'Admin',
    entityId: String(admin._id),
    summary: `Updated admin profile for "${admin.email}"`,
    changes,
    ip,
  });

  return admin.toJSON();
}

export async function getNotificationPreferences(adminId) {
  const admin = await Admin.findById(adminId).select('notificationPreferences');
  if (!admin) {
    throw ApiError.notFound('Admin account not found');
  }

  return (
    admin.notificationPreferences?.toObject?.() ??
    admin.notificationPreferences ?? {
      email: true,
      orders: true,
      merchants: true,
      customers: false,
      system: true,
    }
  );
}

export async function updateNotificationPreferences(adminId, payload, ip = '') {
  const admin = await Admin.findById(adminId);
  if (!admin) {
    throw ApiError.notFound('Admin account not found');
  }

  const currentPrefs = admin.notificationPreferences?.toObject?.() ??
    admin.notificationPreferences ?? {
      email: true,
      orders: true,
      merchants: true,
      customers: false,
      system: true,
    };

  const nextPrefs = {
    email: payload.email ?? currentPrefs.email,
    orders: payload.orders ?? currentPrefs.orders,
    merchants: payload.merchants ?? currentPrefs.merchants,
    customers: payload.customers ?? currentPrefs.customers,
    system: payload.system ?? currentPrefs.system,
  };

  admin.notificationPreferences = nextPrefs;
  await admin.save();

  await recordAudit({
    admin: { id: String(admin._id), name: admin.name, email: admin.email },
    action: 'update',
    entity: 'Admin',
    entityId: String(admin._id),
    summary: `Updated notification preferences for "${admin.email}"`,
    changes: { notificationPreferences: { from: currentPrefs, to: nextPrefs } },
    ip,
  });

  return admin.notificationPreferences.toObject();
}
