import { asyncHandler } from '../middlewares/asyncHandler.js';
import { listAuditLogs } from '../services/audit.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';

export const getAuditLogs = asyncHandler(async (req, res) => {
  const { data, meta } = await listAuditLogs(req.query);
  return sendSuccess(res, data, meta);
});
