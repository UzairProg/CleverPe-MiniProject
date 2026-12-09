/**
 * Send a standardized success response: { success: true, data, meta? }.
 */
export function sendSuccess(res, data, meta = undefined, statusCode = 200) {
  const payload = { success: true, data };
  if (meta !== undefined) {
    payload.meta = meta;
  }
  return res.status(statusCode).json(payload);
}

/**
 * Send a standardized error response: { success: false, error: { code, message, details? } }.
 */
export function sendError(res, statusCode, code, message, details = undefined) {
  const error = { code, message };
  if (details !== undefined) {
    error.details = details;
  }
  return res.status(statusCode).json({ success: false, error });
}
