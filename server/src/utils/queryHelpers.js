/**
 * Parse pagination parameters with limit capped at 100.
 */
export function parsePagination(query = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const rawLimit = Number.parseInt(query.limit, 10) || 20;
  const limit = Math.min(100, Math.max(1, rawLimit));
  const skip = (page - 1) * limit;

  return { page, limit, skip };
}

/**
 * Build standard pagination meta object.
 */
export function buildPaginationMeta(page, limit, total) {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

/**
 * Parse `sort=field:asc|desc` against an allowlist of sortable fields.
 */
export function parseSort(sortStr, allowedFields = [], defaultSort = { createdAt: -1 }) {
  if (!sortStr || typeof sortStr !== 'string') {
    return defaultSort;
  }

  const [field, direction = 'desc'] = sortStr.split(':');
  if (!allowedFields.includes(field)) {
    return defaultSort;
  }

  return { [field]: direction.toLowerCase() === 'asc' ? 1 : -1 };
}

/**
 * Escape special regex characters in user search strings.
 */
export function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Compute diff summary between previous and updated plain objects.
 */
export function computeDiff(before = {}, after = {}, fields = []) {
  const changes = {};
  for (const field of fields) {
    const prev = before[field];
    const next = after[field];
    if (next !== undefined && JSON.stringify(prev) !== JSON.stringify(next)) {
      changes[field] = { from: prev, to: next };
    }
  }
  return Object.keys(changes).length > 0 ? changes : null;
}
