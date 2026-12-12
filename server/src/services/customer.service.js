import mongoose from 'mongoose';
import { Customer } from '../models/Customer.model.js';
import { Order } from '../models/Order.model.js';
import { ApiError } from '../utils/ApiError.js';
import { buildCsv } from '../utils/csv.js';
import { paiseToINR } from '../utils/currency.js';
import { formatIST, getISTDateRange, getISTLastNDaysRange } from '../utils/dateRange.js';
import {
  buildPaginationMeta,
  computeDiff,
  escapeRegex,
  parsePagination,
  parseSort,
} from '../utils/queryHelpers.js';
import { serializeCustomer, serializeOrder } from '../utils/serializers.js';
import { recordAudit } from './audit.service.js';

const SORT_FIELD_MAP = {
  name: 'name',
  joinedAt: 'joinedAt',
  joined: 'joinedAt',
  totalSpent: 'totalSpentPaise',
  spent: 'totalSpentPaise',
  orderCount: 'orderCount',
  orders: 'orderCount',
  totalOrders: 'orderCount',
};

function resolveCustomerSort(sortStr, sortByParam) {
  if (sortStr && typeof sortStr === 'string') {
    const [rawField, rawDir = 'desc'] = sortStr.split(':');
    const mappedField = SORT_FIELD_MAP[rawField];
    if (mappedField) {
      return { [mappedField]: rawDir.toLowerCase() === 'asc' ? 1 : -1, _id: 1 };
    }
  }
  if (sortByParam && SORT_FIELD_MAP[sortByParam]) {
    return { [SORT_FIELD_MAP[sortByParam]]: -1, _id: 1 };
  }
  return { totalSpentPaise: -1, _id: 1 };
}

function buildCustomerMatchFilter(query) {
  const filter = {};
  const searchTerm = query.q || query.search;

  if (searchTerm) {
    const regex = new RegExp(escapeRegex(searchTerm), 'i');
    filter.$or = [{ name: regex }, { phone: regex }, { email: regex }];
  }

  if (query.city) {
    filter.city = new RegExp(`^${escapeRegex(query.city)}$`, 'i');
  }

  if (query.isBlocked !== undefined) {
    filter.isBlocked = query.isBlocked;
  }

  if (query.from || query.to) {
    const { start, end } = getISTDateRange('custom', query.from, query.to);
    filter.joinedAt = { $gte: start, $lte: end };
  } else if (query.joinedRange && query.joinedRange !== 'all') {
    const days = Number(query.joinedRange);
    if (Number.isFinite(days) && days > 0) {
      const { start, end } = getISTLastNDaysRange(days);
      filter.joinedAt = { $gte: start, $lte: end };
    }
  }

  return filter;
}

function buildCustomerAggregationPipeline(query) {
  const matchFilter = buildCustomerMatchFilter(query);
  const pipeline = [
    { $match: matchFilter },
    {
      $lookup: {
        from: 'orders',
        let: { customerId: '$_id' },
        pipeline: [
          { $match: { $expr: { $eq: ['$customer', '$$customerId'] } } },
          {
            $group: {
              _id: null,
              orderCount: { $sum: 1 },
              totalSpentPaise: {
                $sum: { $cond: [{ $eq: ['$status', 'Delivered'] }, '$amountPaise', 0] },
              },
            },
          },
        ],
        as: 'orderStats',
      },
    },
    {
      $addFields: {
        orderStatsDoc: { $arrayElemAt: ['$orderStats', 0] },
      },
    },
    {
      $addFields: {
        orderCount: { $ifNull: ['$orderStatsDoc.orderCount', 0] },
        totalSpentPaise: { $ifNull: ['$orderStatsDoc.totalSpentPaise', 0] },
      },
    },
    { $project: { orderStats: 0, orderStatsDoc: 0 } },
  ];

  const postMatch = {};
  if (query.minOrders !== undefined || query.maxOrders !== undefined) {
    postMatch.orderCount = {};
    if (query.minOrders !== undefined) postMatch.orderCount.$gte = query.minOrders;
    if (query.maxOrders !== undefined) postMatch.orderCount.$lte = query.maxOrders;
  }

  if (query.minSpent !== undefined || query.maxSpent !== undefined) {
    postMatch.totalSpentPaise = {};
    if (query.minSpent !== undefined)
      postMatch.totalSpentPaise.$gte = Math.round(query.minSpent * 100);
    if (query.maxSpent !== undefined)
      postMatch.totalSpentPaise.$lte = Math.round(query.maxSpent * 100);
  }

  if (Object.keys(postMatch).length > 0) {
    pipeline.push({ $match: postMatch });
  }

  return pipeline;
}

export async function listCustomers(query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const sort = resolveCustomerSort(query.sort, query.sortBy);
  const basePipeline = buildCustomerAggregationPipeline(query);

  const [aggResult] = await Customer.aggregate([
    ...basePipeline,
    {
      $facet: {
        rows: [{ $sort: sort }, { $skip: skip }, { $limit: limit }],
        totalCount: [{ $count: 'count' }],
        summary: [
          {
            $group: {
              _id: null,
              totalCustomers: { $sum: 1 },
              totalOrders: { $sum: '$orderCount' },
              totalSpentPaise: { $sum: '$totalSpentPaise' },
            },
          },
        ],
      },
    },
  ]);

  const rows = aggResult?.rows ?? [];
  const total = aggResult?.totalCount?.[0]?.count ?? 0;
  const rawSummary = aggResult?.summary?.[0] ?? {};

  const summary = {
    totalCustomers: rawSummary.totalCustomers ?? 0,
    totalOrders: rawSummary.totalOrders ?? 0,
    totalSpent: paiseToINR(rawSummary.totalSpentPaise ?? 0),
  };

  return {
    data: {
      customers: rows.map(serializeCustomer),
      summary,
    },
    meta: buildPaginationMeta(page, limit, total),
  };
}

export async function getCustomerById(id, query = {}) {
  const customer = await Customer.findById(id);
  if (!customer) {
    throw ApiError.notFound('Customer not found');
  }

  const { page, limit, skip } = parsePagination(query);
  const customerObjectId = new mongoose.Types.ObjectId(id);

  const [statsAgg, orders, orderTotal] = await Promise.all([
    Order.aggregate([
      { $match: { customer: customerObjectId } },
      {
        $group: {
          _id: null,
          orderCount: { $sum: 1 },
          deliveredCount: {
            $sum: { $cond: [{ $eq: ['$status', 'Delivered'] }, 1, 0] },
          },
          totalSpentPaise: {
            $sum: { $cond: [{ $eq: ['$status', 'Delivered'] }, '$amountPaise', 0] },
          },
        },
      },
    ]),
    Order.find({ customer: customerObjectId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('merchant', 'name businessName category city')
      .lean(),
    Order.countDocuments({ customer: customerObjectId }),
  ]);

  const rawStats = statsAgg[0] || {};
  const orderCount = rawStats.orderCount ?? 0;
  const deliveredCount = rawStats.deliveredCount ?? 0;
  const totalSpentPaise = rawStats.totalSpentPaise ?? 0;

  return {
    ...serializeCustomer({ ...customer.toObject(), orderCount, totalSpentPaise }),
    stats: {
      orderCount,
      deliveredCount,
      totalSpent: paiseToINR(totalSpentPaise),
      avgOrderValue:
        deliveredCount > 0 ? paiseToINR(Math.round(totalSpentPaise / deliveredCount)) : 0,
    },
    orders: orders.map(serializeOrder),
    ordersMeta: buildPaginationMeta(page, limit, orderTotal),
  };
}

export async function getCustomerOrders(id, query = {}) {
  const exists = await Customer.exists({ _id: id });
  if (!exists) {
    throw ApiError.notFound('Customer not found');
  }

  const { page, limit, skip } = parsePagination(query);
  const sort = parseSort(query.sort, ['createdAt', 'amountPaise', 'status'], { createdAt: -1 });

  const [orders, total] = await Promise.all([
    Order.find({ customer: id })
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate('merchant', 'name businessName category city')
      .populate('customer', 'name email phone city')
      .lean(),
    Order.countDocuments({ customer: id }),
  ]);

  return {
    data: orders.map(serializeOrder),
    meta: buildPaginationMeta(page, limit, total),
  };
}

export async function updateCustomer(id, payload, admin, ip) {
  const customer = await Customer.findById(id);
  if (!customer) {
    throw ApiError.notFound('Customer not found');
  }

  const before = customer.toObject();
  const allowedFields = ['name', 'email', 'phone', 'city', 'state', 'isBlocked'];
  const updates = {};

  for (const field of allowedFields) {
    if (payload[field] !== undefined) {
      updates[field] = payload[field];
    }
  }

  Object.assign(customer, updates);
  await customer.save();

  const serialized = serializeCustomer(customer);
  const changes = computeDiff(before, customer.toObject(), Object.keys(updates));

  await recordAudit({
    admin,
    action: 'update',
    entity: 'Customer',
    entityId: serialized.id,
    summary: `Updated customer "${serialized.name}"`,
    changes,
    ip,
  });

  return serialized;
}

export async function deleteCustomer(id, admin, ip) {
  const customer = await Customer.findById(id);
  if (!customer) {
    throw ApiError.notFound('Customer not found');
  }

  await customer.deleteOne();

  await recordAudit({
    admin,
    action: 'delete',
    entity: 'Customer',
    entityId: String(customer._id),
    summary: `Deleted customer "${customer.name}"`,
    changes: { deleted: { name: customer.name, phone: customer.phone } },
    ip,
  });

  return { id: String(customer._id), deleted: true };
}

export async function exportCustomersCsv(query = {}) {
  const sort = resolveCustomerSort(query.sort, query.sortBy);
  const pipeline = [...buildCustomerAggregationPipeline(query), { $sort: sort }];
  const rows = await Customer.aggregate(pipeline);

  const headers = [
    'Name',
    'Email',
    'Phone',
    'City',
    'State',
    'Joined At (IST)',
    'Blocked',
    'Total Orders',
    'Total Spent (INR)',
  ];

  const csvRows = rows.map((c) => [
    c.name,
    c.email || '',
    c.phone,
    c.city,
    c.state || '',
    c.joinedAt ? formatIST(c.joinedAt, 'YYYY-MM-DD') : '',
    c.isBlocked ? 'Yes' : 'No',
    c.orderCount ?? 0,
    paiseToINR(c.totalSpentPaise ?? 0),
  ]);

  return buildCsv(headers, csvRows);
}
