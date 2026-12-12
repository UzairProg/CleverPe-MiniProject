import { asyncHandler } from '../middlewares/asyncHandler.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import * as orderService from '../services/order.service.js';

export const listOrders = asyncHandler(async (req, res) => {
  const { data, meta } = await orderService.listOrders(req.query);
  return sendSuccess(res, data, meta);
});

export const getOrderById = asyncHandler(async (req, res) => {
  const data = await orderService.getOrderById(req.params.id);
  return sendSuccess(res, data);
});

export const updateOrder = asyncHandler(async (req, res) => {
  const data = await orderService.updateOrder(req.params.id, req.body, req.admin, req.ip);
  return sendSuccess(res, data);
});

export const deleteOrder = asyncHandler(async (req, res) => {
  const data = await orderService.deleteOrder(req.params.id, req.admin, req.ip);
  return sendSuccess(res, data);
});

export const exportOrders = asyncHandler(async (req, res) => {
  const csv = await orderService.exportOrdersCsv(req.query);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="orders.csv"');
  return res.status(200).send(csv);
});
