import mongoose from 'mongoose';
import { Merchant } from '../models/Merchant.model.js';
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
import { serializeMerchant } from '../utils/serializers.js';
import { recordAudit } from './audit.service.js';
import { createNotification } from './notification.service.js';

const SORTABLE_MERCHANT_FIELDS = [
  'businessName',
  'name',
  'city',
  'category',
  'commissionRate',
  'status',
  'onboardedAt',
  'createdAt',
  'gmvPaise',
];

function buildMerchantMatchFilter(query) {
  const filter = {};
  const searchTerm = query.q || query.search;

  if (searchTerm) {
    const regex = new RegExp(escapeRegex(searchTerm), 'i');
    filter.$or = [
      { name: regex },
      { businessName: regex },
      { email: regex },
      { phone: regex },
      { gstin: regex },
      { city: regex },
    ];
  }

  if (query.status) {
    filter.status = query.status;
  }

  const category = query.category || query.businessType;
  if (category) {
    filter.category = category;
  }

  if (query.city) {
    filter.city = new RegExp(`^${escapeRegex(query.city)}$`, 'i');
  }

  if (query.minCommission !== undefined || query.maxCommission !== undefined) {
    filter.commissionRate = {};
    if (query.minCommission !== undefined) filter.commissionRate.$gte = query.minCommission;
    if (query.maxCommission !== undefined) filter.commissionRate.$lte = query.maxCommission;
  }

  if (query.from || query.to) {
    const { start, end } = getISTDateRange('custom', query.from, query.to);
    filter.onboardedAt = { $gte: start, $lte: end };
  }

  return filter;
}

export async function listMerchants(query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const filter = buildMerchantMatchFilter(query);
  const sort = parseSort(query.sort, SORTABLE_MERCHANT_FIELDS, { createdAt: -1 });

  const gmvFilter = {};
  if (query.minGmv !== undefined) gmvFilter.$gte = Math.round(query.minGmv * 100);
  if (query.maxGmv !== undefined) gmvFilter.$lte = Math.round(query.maxGmv * 100);

  const pipeline = [
    { $match: filter },
    {
      $lookup: {
        from: 'orders',
        let: { merchantId: '$_id' },
        pipeline: [
          { $match: { $expr: { $eq: ['$merchant', '$$merchantId'] } } },
          {
            $group: {
              _id: null,
              totalOrders: { $sum: 1 },
              gmvPaise: {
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
        totalOrders: { $ifNull: ['$orderStatsDoc.totalOrders', 0] },
        gmvPaise: { $ifNull: ['$orderStatsDoc.gmvPaise', 0] },
      },
    },
    { $project: { orderStats: 0, orderStatsDoc: 0 } },
  ];

  if (Object.keys(gmvFilter).length > 0) {
    pipeline.push({ $match: { gmvPaise: gmvFilter } });
  }

  pipeline.push({
    $facet: {
      rows: [{ $sort: sort }, { $skip: skip }, { $limit: limit }],
      totalCount: [{ $count: 'count' }],
      statusCounts: [
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ],
    },
  });

  const [aggResult] = await Merchant.aggregate(pipeline);
  const rows = aggResult?.rows ?? [];
  const total = aggResult?.totalCount?.[0]?.count ?? 0;

  const statusCounts = { active: 0, inactive: 0, suspended: 0 };
  for (const item of aggResult?.statusCounts ?? []) {
    if (item._id in statusCounts) {
      statusCounts[item._id] = item.count;
    }
  }

  const serialized = rows.map((doc) => ({
    ...serializeMerchant(doc),
    totalOrders: doc.totalOrders ?? 0,
    gmv: paiseToINR(doc.gmvPaise ?? 0),
  }));

  return {
    data: serialized,
    meta: {
      ...buildPaginationMeta(page, limit, total),
      stats: {
        total,
        ...statusCounts,
      },
    },
  };
}

export async function getMerchantById(id) {
  const merchant = await Merchant.findById(id);
  if (!merchant) {
    throw ApiError.notFound('Merchant not found');
  }

  const merchantObjectId = new mongoose.Types.ObjectId(id);
  const { start, end, startIST } = getISTLastNDaysRange(30);

  const [statsAgg, sparklineAgg] = await Promise.all([
    Order.aggregate([
      { $match: { merchant: merchantObjectId } },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          completedOrders: {
            $sum: { $cond: [{ $eq: ['$status', 'Delivered'] }, 1, 0] },
          },
          gmvPaise: {
            $sum: { $cond: [{ $eq: ['$status', 'Delivered'] }, '$amountPaise', 0] },
          },
          settledPaise: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$status', 'Delivered'] },
                    { $eq: ['$settlementStatus', 'settled'] },
                  ],
                },
                '$amountPaise',
                0,
              ],
            },
          },
          unsettledPaise: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$status', 'Delivered'] },
                    { $eq: ['$settlementStatus', 'unsettled'] },
                  ],
                },
                '$amountPaise',
                0,
              ],
            },
          },
        },
      },
    ]),
    Order.aggregate([
      {
        $match: {
          merchant: merchantObjectId,
          status: 'Delivered',
          createdAt: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$createdAt',
              timezone: 'Asia/Kolkata',
            },
          },
          orders: { $sum: 1 },
          gmvPaise: { $sum: '$amountPaise' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const bucketMap = new Map(sparklineAgg.map((entry) => [entry._id, entry]));
  const sparkline = [];
  for (let i = 0; i < 30; i++) {
    const day = startIST.add(i, 'day');
    const key = day.format('YYYY-MM-DD');
    const hit = bucketMap.get(key);
    sparkline.push({
      date: key,
      label: day.format('DD MMM'),
      orders: hit?.orders ?? 0,
      gmv: paiseToINR(hit?.gmvPaise ?? 0),
    });
  }

  const rawStats = statsAgg[0] || {};
  return {
    ...serializeMerchant(merchant),
    stats: {
      totalOrders: rawStats.totalOrders ?? 0,
      completedOrders: rawStats.completedOrders ?? 0,
      gmv: paiseToINR(rawStats.gmvPaise ?? 0),
      settledAmount: paiseToINR(rawStats.settledPaise ?? 0),
      unsettledAmount: paiseToINR(rawStats.unsettledPaise ?? 0),
    },
    sparkline,
  };
}

export async function createMerchant(payload, admin, ip) {
  const docData = {
    name: payload.ownerName || payload.name,
    businessName: payload.businessName,
    phone: payload.phone ?? '',
    category: payload.category || payload.businessType,
    city: payload.city,
    state: payload.state ?? '',
    gstin: payload.gstin || payload.GSTIN || '',
    commissionRate: payload.commissionRate,
    status: payload.status || 'active',
    onboardedAt: payload.onboardedAt ? new Date(payload.onboardedAt) : new Date(),
    settlementBank: payload.settlementBank || { accountHolderName: '', accountLast4: '' },
  };

  if (payload.email) {
    docData.email = payload.email;
  }

  const merchant = await Merchant.create(docData);
  const serialized = serializeMerchant(merchant);

  await recordAudit({
    admin,
    action: 'create',
    entity: 'Merchant',
    entityId: serialized.id,
    summary: `Created merchant "${serialized.businessName}"`,
    changes: { created: { businessName: serialized.businessName, status: serialized.status } },
    ip,
  });

  await createNotification({
    title: 'New Merchant Registered',
    type: 'Merchants',
    message: `${serialized.businessName} (${serialized.ownerName}) onboarded for ${serialized.city}.`,
    metadata: { entity: 'Merchant', entityId: serialized.id },
  });

  return serialized;
}

export async function updateMerchant(id, payload, admin, ip) {
  const merchant = await Merchant.findById(id);
  if (!merchant) {
    throw ApiError.notFound('Merchant not found');
  }

  const before = merchant.toObject();
  const updates = {};

  if (payload.ownerName !== undefined || payload.name !== undefined) {
    updates.name = payload.ownerName || payload.name;
  }
  if (payload.businessName !== undefined) updates.businessName = payload.businessName;
  if (payload.email !== undefined) updates.email = payload.email;
  if (payload.phone !== undefined) updates.phone = payload.phone;
  if (payload.category !== undefined || payload.businessType !== undefined) {
    updates.category = payload.category || payload.businessType;
  }
  if (payload.city !== undefined) updates.city = payload.city;
  if (payload.state !== undefined) updates.state = payload.state;
  if (payload.gstin !== undefined || payload.GSTIN !== undefined) {
    updates.gstin = payload.gstin ?? payload.GSTIN;
  }
  if (payload.commissionRate !== undefined) updates.commissionRate = payload.commissionRate;
  if (payload.status !== undefined) updates.status = payload.status;
  if (payload.onboardedAt !== undefined) updates.onboardedAt = new Date(payload.onboardedAt);
  if (payload.settlementBank !== undefined) {
    updates.settlementBank = {
      accountHolderName:
        payload.settlementBank.accountHolderName ??
        merchant.settlementBank?.accountHolderName ??
        '',
      accountLast4:
        payload.settlementBank.accountLast4 ?? merchant.settlementBank?.accountLast4 ?? '',
    };
  }

  Object.assign(merchant, updates);
  await merchant.save();

  const serialized = serializeMerchant(merchant);
  const changes = computeDiff(before, merchant.toObject(), Object.keys(updates));

  await recordAudit({
    admin,
    action: 'update',
    entity: 'Merchant',
    entityId: serialized.id,
    summary: `Updated merchant "${serialized.businessName}"`,
    changes,
    ip,
  });

  return serialized;
}

export async function updateMerchantStatus(id, status, admin, ip) {
  const merchant = await Merchant.findById(id);
  if (!merchant) {
    throw ApiError.notFound('Merchant not found');
  }

  const prevStatus = merchant.status;
  merchant.status = status;
  await merchant.save();

  const serialized = serializeMerchant(merchant);
  await recordAudit({
    admin,
    action: 'update',
    entity: 'Merchant',
    entityId: serialized.id,
    summary: `Changed merchant "${serialized.businessName}" status from ${prevStatus} to ${status}`,
    changes: { status: { from: prevStatus, to: status } },
    ip,
  });

  await createNotification({
    title: 'Merchant Status Changed',
    type: 'Merchants',
    message: `${serialized.businessName} (${serialized.city}) status updated from ${prevStatus} to ${status}.`,
    metadata: { entity: 'Merchant', entityId: serialized.id },
  });

  return serialized;
}

export async function deleteMerchant(id, admin, ip) {
  const merchant = await Merchant.findById(id);
  if (!merchant) {
    throw ApiError.notFound('Merchant not found');
  }

  const unsettledOrdersCount = await Order.countDocuments({
    merchant: merchant._id,
    settlementStatus: 'unsettled',
    status: { $nin: ['Cancelled', 'Refunded'] },
  });

  if (unsettledOrdersCount > 0) {
    throw ApiError.conflict(
      `Cannot delete merchant with ${unsettledOrdersCount} unsettled order(s). Please settle pending orders first.`
    );
  }

  await merchant.deleteOne();

  await recordAudit({
    admin,
    action: 'delete',
    entity: 'Merchant',
    entityId: String(merchant._id),
    summary: `Deleted merchant "${merchant.businessName}"`,
    changes: { deleted: { businessName: merchant.businessName, status: merchant.status } },
    ip,
  });

  return { id: String(merchant._id), deleted: true };
}

export async function exportMerchantsCsv(query = {}) {
  const filter = buildMerchantMatchFilter(query);
  const merchants = await Merchant.find(filter).sort({ createdAt: -1 }).lean();

  const headers = [
    'Business Name',
    'Owner Name',
    'Category',
    'City',
    'State',
    'Email',
    'Phone',
    'GSTIN',
    'Commission (%)',
    'Status',
    'Onboarded At (IST)',
  ];

  const rows = merchants.map((m) => [
    m.businessName,
    m.name,
    m.category,
    m.city,
    m.state || '',
    m.email || '',
    m.phone || '',
    m.gstin || '',
    m.commissionRate,
    m.status,
    m.onboardedAt ? formatIST(m.onboardedAt, 'YYYY-MM-DD') : '',
  ]);

  return buildCsv(headers, rows);
}
