import { asyncHandler } from '../middlewares/asyncHandler.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import * as merchantService from '../services/merchant.service.js';

export const listMerchants = asyncHandler(async (req, res) => {
  const { data, meta } = await merchantService.listMerchants(req.query);
  return sendSuccess(res, data, meta);
});

export const getMerchantById = asyncHandler(async (req, res) => {
  const data = await merchantService.getMerchantById(req.params.id);
  return sendSuccess(res, data);
});

export const createMerchant = asyncHandler(async (req, res) => {
  const data = await merchantService.createMerchant(req.body, req.admin, req.ip);
  return sendSuccess(res, data, undefined, 201);
});

export const updateMerchant = asyncHandler(async (req, res) => {
  const data = await merchantService.updateMerchant(req.params.id, req.body, req.admin, req.ip);
  return sendSuccess(res, data);
});

export const updateMerchantStatus = asyncHandler(async (req, res) => {
  const data = await merchantService.updateMerchantStatus(
    req.params.id,
    req.body.status,
    req.admin,
    req.ip
  );
  return sendSuccess(res, data);
});

export const deleteMerchant = asyncHandler(async (req, res) => {
  const data = await merchantService.deleteMerchant(req.params.id, req.admin, req.ip);
  return sendSuccess(res, data);
});

export const exportMerchants = asyncHandler(async (req, res) => {
  const csv = await merchantService.exportMerchantsCsv(req.query);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="merchants.csv"');
  return res.status(200).send(csv);
});
