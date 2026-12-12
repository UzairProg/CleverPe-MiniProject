import mongoose from 'mongoose';
import { Customer } from '../models/Customer.model.js';
import { Merchant } from '../models/Merchant.model.js';
import { Order } from '../models/Order.model.js';
import { ApiError } from '../utils/ApiError.js';
import { buildCsv } from '../utils/csv.js';
import { inrToPaise, paiseToINR } from '../utils/currency.js';
import { formatIST, getISTDateRange } from '../utils/dateRange.js';
import {
  buildPaginationMeta,
  computeDiff,
  escapeRegex,
  parsePagination,
  parseSort,
} from '../utils/queryHelpers.js';
import { serializeOrder } from '../utils/serializers.js';
import { recordAudit } from './audit.service.js';
import { createNotification } from './notification.service.js';

const SORTABLE_ORDER_FIELDS = ['createdAt', 'amountPaise', 'status', 'paymentMethod', 'orderId'];

async function buildOrderFilter(query) {
  const filter = {};

  if (query.status) {
    filter.status = query.status;
  }

  if (query.paymentMethod) {
    filter.paymentMethod = query.paymentMethod;
  }

  if (query.settlementStatus) {
    filter.settlementStatus = query.settlementStatus;
  }

  if (query.range || query.from || query.to) {
    const { start, end } = getISTDateRange(query.range, query.from, query.to);
    filter.createdAt = { $gte: start, $lte: end };
  }

  if (query.minAmount !== undefined || query.maxAmount !== undefined) {
    filter.amountPaise = {};
    if (query.minAmount !== undefined) filter.amountPaise.$gte = inrToPaise(query.minAmount);
    if (query.maxAmount !== undefined) filter.amountPaise.$lte = inrToPaise(query.maxAmount);
  }

  if (query.merchant) {
    if (mongoose.isValidObjectId(query.merchant)) {
      filter.merchant = new mongoose.Types.ObjectId(query.merchant);
    } else {
      const mRegex = new RegExp(escapeRegex(query.merchant), 'i');
      const matchedMerchants = await Merchant.find({
        $or: [{ businessName: mRegex }, { name: mRegex }],
      })
        .select('_id')
        .lean();
      filter.merchant = { $in: matchedMerchants.map((m) => m._id) };
    }
  }

  const searchTerm = query.q || query.search;
  if (searchTerm) {
    const regex = new RegExp(escapeRegex(searchTerm), 'i');
    const [matchedCustomers, matchedMerchants] = await Promise.all([
      Customer.find({ $or: [{ name: regex }, { phone: regex }] })
        .select('_id')
        .lean(),
      Merchant.find({ $or: [{ businessName: regex }, { name: regex }] })
        .select('_id')
        .lean(),
    ]);

    const orClauses = [{ orderId: regex }];
    if (matchedCustomers.length > 0) {
      orClauses.push({ customer: { $in: matchedCustomers.map((c) => c._id) } });
    }
    if (matchedMerchants.length > 0) {
      orClauses.push({ merchant: { $in: matchedMerchants.map((m) => m._id) } });
    }
    filter.$or = orClauses;
  }

  return filter;
}

export async function listOrders(query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const filter = await buildOrderFilter(query);
  const sort = parseSort(query.sort, SORTABLE_ORDER_FIELDS, { createdAt: -1 });

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate('customer', 'name email phone city')
      .populate('merchant', 'name businessName category city')
      .lean(),
    Order.countDocuments(filter),
  ]);

  return {
    data: orders.map(serializeOrder),
    meta: buildPaginationMeta(page, limit, total),
  };
}

export async function getOrderById(id) {
  const order = await Order.findById(id)
    .populate('customer', 'name email phone city')
    .populate('merchant', 'name businessName category city')
    .lean();

  if (!order) {
    throw ApiError.notFound('Order not found');
  }

  return serializeOrder(order);
}

export async function updateOrder(id, payload, admin, ip) {
  const order = await Order.findById(id);
  if (!order) {
    throw ApiError.notFound('Order not found');
  }

  const before = order.toObject();
  const updatedFields = [];

  if (payload.status !== undefined) {
    order.status = payload.status;
    updatedFields.push('status');
  }

  if (payload.paymentMethod !== undefined) {
    order.paymentMethod = payload.paymentMethod;
    updatedFields.push('paymentMethod');
  }

  if (payload.settlementStatus !== undefined) {
    order.settlementStatus = payload.settlementStatus;
    updatedFields.push('settlementStatus');
  }

  if (payload.items !== undefined) {
    const normalizedItems = payload.items.map((item) => {
      const quantity = Number(item.quantity ?? item.qty);
      const unitPricePaise = inrToPaise(item.unitPrice ?? item.price);
      return {
        name: item.name,
        quantity,
        unitPricePaise,
      };
    });

    order.items = normalizedItems;
    order.amountPaise = normalizedItems.reduce(
      (sum, item) => sum + item.quantity * item.unitPricePaise,
      0
    );
    updatedFields.push('items', 'amountPaise');
  }

  await order.save();
  await order.populate([
    { path: 'customer', select: 'name email phone city' },
    { path: 'merchant', select: 'name businessName category city' },
  ]);

  const serialized = serializeOrder(order);
  const changes = computeDiff(before, order.toObject(), updatedFields);

  await recordAudit({
    admin,
    action: 'update',
    entity: 'Order',
    entityId: serialized.id,
    summary: `Updated order "${serialized.orderId}"`,
    changes,
    ip,
  });

  if (changes?.status) {
    await createNotification({
      title: `Order ${serialized.orderId} Updated`,
      type: 'Orders',
      message: `Order status changed from ${changes.status.from} to ${changes.status.to} for ${serialized.merchantName || 'merchant'}.`,
      metadata: { entity: 'Order', entityId: serialized.id },
    });
  }

  return serialized;
}

export async function deleteOrder(id, admin, ip) {
  const order = await Order.findById(id);
  if (!order) {
    throw ApiError.notFound('Order not found');
  }

  await order.deleteOne();

  await recordAudit({
    admin,
    action: 'delete',
    entity: 'Order',
    entityId: String(order._id),
    summary: `Deleted order "${order.orderId}"`,
    changes: { deleted: { orderId: order.orderId, status: order.status } },
    ip,
  });

  return { id: String(order._id), deleted: true };
}

export async function exportOrdersCsv(query = {}) {
  const filter = await buildOrderFilter(query);
  const orders = await Order.find(filter)
    .sort({ createdAt: -1 })
    .limit(5000)
    .populate('customer', 'name phone')
    .populate('merchant', 'businessName name')
    .lean();

  const headers = [
    'Order ID',
    'Customer Name',
    'Customer Phone',
    'Merchant',
    'Amount (INR)',
    'Payment Method',
    'Status',
    'Settlement Status',
    'Order Date (IST)',
  ];

  const rows = orders.map((o) => [
    o.orderId,
    o.customer?.name || '',
    o.customer?.phone || '',
    o.merchant?.businessName || o.merchant?.name || '',
    paiseToINR(o.amountPaise),
    o.paymentMethod,
    o.status,
    o.settlementStatus,
    formatIST(o.createdAt, 'YYYY-MM-DD HH:mm:ss'),
  ]);

  return buildCsv(headers, rows);
}
