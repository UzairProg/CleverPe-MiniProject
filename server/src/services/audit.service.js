import { AuditLog } from '../models/AuditLog.model.js';
import { getISTDateRange } from '../utils/dateRange.js';
import { buildPaginationMeta, parsePagination } from '../utils/queryHelpers.js';

/**
 * Record an admin write operation in the audit trail.
 */
export async function recordAudit({
  admin,
  action,
  entity,
  entityId,
  summary,
  changes = null,
  ip = '',
}) {
  if (!admin?.id) return null;

  return AuditLog.create({
    admin: admin.id,
    adminName: admin.name || '',
    adminEmail: admin.email || '',
    action,
    entity,
    entityId: String(entityId),
    summary,
    changes,
    ip,
  });
}

/**
 * List paginated audit logs with optional filters.
 */
export async function listAuditLogs(query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const filter = {};

  if (query.entity) filter.entity = query.entity;
  if (query.action) filter.action = query.action;
  if (query.admin) filter.admin = query.admin;
  if (query.from || query.to) {
    const { start, end } = getISTDateRange('custom', query.from, query.to);
    filter.createdAt = { $gte: start, $lte: end };
  }

  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('admin', 'name email role')
      .lean(),
    AuditLog.countDocuments(filter),
  ]);

  const formatted = logs.map((log) => ({
    ...log,
    id: String(log._id),
    _id: String(log._id),
  }));

  return {
    data: formatted,
    meta: buildPaginationMeta(page, limit, total),
  };
}
