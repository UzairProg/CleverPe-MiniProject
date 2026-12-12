import { asyncHandler } from '../middlewares/asyncHandler.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import * as customerService from '../services/customer.service.js';

export const listCustomers = asyncHandler(async (req, res) => {
  const { data, meta } = await customerService.listCustomers(req.query);
  return sendSuccess(res, data, meta);
});

export const getCustomerById = asyncHandler(async (req, res) => {
  const data = await customerService.getCustomerById(req.params.id, req.query);
  return sendSuccess(res, data);
});

export const getCustomerOrders = asyncHandler(async (req, res) => {
  const { data, meta } = await customerService.getCustomerOrders(req.params.id, req.query);
  return sendSuccess(res, data, meta);
});

export const updateCustomer = asyncHandler(async (req, res) => {
  const data = await customerService.updateCustomer(req.params.id, req.body, req.admin, req.ip);
  return sendSuccess(res, data);
});

export const deleteCustomer = asyncHandler(async (req, res) => {
  const data = await customerService.deleteCustomer(req.params.id, req.admin, req.ip);
  return sendSuccess(res, data);
});

export const exportCustomers = asyncHandler(async (req, res) => {
  const csv = await customerService.exportCustomersCsv(req.query);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="customers.csv"');
  return res.status(200).send(csv);
});
