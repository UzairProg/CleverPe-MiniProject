import { asyncHandler } from '../middlewares/asyncHandler.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { globalSearch } from '../services/search.service.js';

export const searchAll = asyncHandler(async (req, res) => {
  const data = await globalSearch(req.query.q);
  return sendSuccess(res, data);
});
