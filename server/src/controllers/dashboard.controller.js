import { asyncHandler } from '../middlewares/asyncHandler.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import * as dashboardService from '../services/dashboard.service.js';

export const getSummary = asyncHandler(async (req, res) => {
  const data = await dashboardService.getDashboardSummary(req.query);
  return sendSuccess(res, data);
});

export const getOrdersOverTime = asyncHandler(async (req, res) => {
  const data = await dashboardService.getOrdersOverTime(req.query);
  return sendSuccess(res, data);
});

export const getTopMerchants = asyncHandler(async (req, res) => {
  const data = await dashboardService.getTopMerchants({
    ...req.query,
    limit: req.query.limit ?? 5,
  });
  return sendSuccess(res, data);
});

export const getPaymentMethods = asyncHandler(async (req, res) => {
  const data = await dashboardService.getPaymentMethods(req.query);
  return sendSuccess(res, data);
});

export const getStatusBreakdown = asyncHandler(async (req, res) => {
  const data = await dashboardService.getStatusBreakdown(req.query);
  return sendSuccess(res, data);
});

export const getSalesByCity = asyncHandler(async (req, res) => {
  const data = await dashboardService.getSalesByCity({
    ...req.query,
    limit: req.query.limit ?? 5,
  });
  return sendSuccess(res, data);
});

export const getRecentOrders = asyncHandler(async (req, res) => {
  const data = await dashboardService.getRecentOrders({
    ...req.query,
    limit: req.query.limit ?? 8,
  });
  return sendSuccess(res, data);
});

export const getSettlementSummary = asyncHandler(async (req, res) => {
  const data = await dashboardService.getSettlementSummary(req.query);
  return sendSuccess(res, data);
});
