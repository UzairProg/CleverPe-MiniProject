import { Notification } from '../models/Notification.model.js';
import { ApiError } from '../utils/ApiError.js';
import { formatIST, nowIST } from '../utils/dateRange.js';
import { escapeRegex } from '../utils/queryHelpers.js';

function formatRelativeTimeIST(dateValue) {
  const created = formatIST(dateValue, 'YYYY-MM-DD HH:mm:ss');
  const now = nowIST();
  const createdMs = new Date(dateValue).getTime();
  const diffMins = Math.max(0, Math.floor((Date.now() - createdMs) / 60000));

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} min${diffMins === 1 ? '' : 's'} ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;

  const createdDay = created.slice(0, 10);
  const yesterdayDay = now.subtract(1, 'day').format('YYYY-MM-DD');
  if (createdDay === yesterdayDay) {
    return `Yesterday, ${formatIST(dateValue, 'h:mm A')}`;
  }

  return formatIST(dateValue, 'DD MMM, h:mm A');
}

export function serializeNotification(doc) {
  if (!doc) return null;
  const raw = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  const id = String(raw._id || raw.id);

  return {
    _id: id,
    id,
    title: raw.title,
    type: raw.type,
    message: raw.message,
    read: Boolean(raw.read),
    time: formatRelativeTimeIST(raw.createdAt),
    createdAt: raw.createdAt,
  };
}

/**
 * Create a persisted notification safely without disrupting primary write operations.
 */
export async function createNotification({ title, type = 'System', message, metadata = null }) {
  try {
    const doc = await Notification.create({ title, type, message, read: false, metadata });
    return serializeNotification(doc);
  } catch {
    return null;
  }
}

export async function listNotifications(query = {}) {
  const filter = {};
  if (query.type) {
    filter.type = query.type;
  }
  if (query.unreadOnly) {
    filter.read = false;
  }
  if (query.q) {
    const regex = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ title: regex }, { message: regex }];
  }

  const limit = Math.min(100, Math.max(1, Number(query.limit) || 50));
  const docs = await Notification.find(filter).sort({ createdAt: -1 }).limit(limit).lean();
  return docs.map(serializeNotification);
}

export async function markNotificationRead(id) {
  const doc = await Notification.findByIdAndUpdate(
    id,
    { $set: { read: true } },
    { new: true }
  ).lean();

  if (!doc) {
    throw ApiError.notFound('Notification not found');
  }

  return serializeNotification(doc);
}

export async function markAllNotificationsRead() {
  const result = await Notification.updateMany({ read: false }, { $set: { read: true } });
  return { modifiedCount: result.modifiedCount ?? 0 };
}
