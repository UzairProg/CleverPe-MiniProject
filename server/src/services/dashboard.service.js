import { Customer } from '../models/Customer.model.js';
import { Merchant } from '../models/Merchant.model.js';
import { ORDER_STATUSES, Order } from '../models/Order.model.js';
import { getCityMeta } from '../utils/cities.js';
import { paiseToINR } from '../utils/currency.js';
import { formatIST, getISTDateRange, IST_TZ } from '../utils/dateRange.js';
import { serializeOrder } from '../utils/serializers.js';

function computePercentChange(current, previous) {
  if (!previous) {
    return current === 0 ? 0 : 100;
  }
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

function formatPercentChange(delta) {
  return delta >= 0 ? `+${delta}%` : `${delta}%`;
}

async function aggregateOrderMetrics(start, end) {
  const [result] = await Order.aggregate([
    { $match: { createdAt: { $gte: start, $lte: end } } },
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
      },
    },
  ]);

  const totalOrders = result?.totalOrders ?? 0;
  const completedOrders = result?.completedOrders ?? 0;
  const gmvPaise = result?.gmvPaise ?? 0;
  const avgOrderValuePaise = completedOrders > 0 ? Math.round(gmvPaise / completedOrders) : 0;
  const successRate =
    totalOrders > 0 ? Number(((completedOrders / totalOrders) * 100).toFixed(2)) : 0;

  return {
    totalOrders,
    completedOrders,
    gmvPaise,
    avgOrderValuePaise,
    successRate,
  };
}

export async function getDashboardSummary({ range = 'month', from, to } = {}) {
  const { range: resolvedRange, start, end, prevStart, prevEnd } = getISTDateRange(range, from, to);

  const [
    currOrders,
    prevOrders,
    totalMerchants,
    prevMerchants,
    activeMerchants,
    totalCustomers,
    prevCustomers,
    newCustomers,
    prevNewCustomers,
  ] = await Promise.all([
    aggregateOrderMetrics(start, end),
    aggregateOrderMetrics(prevStart, prevEnd),
    Merchant.countDocuments({ onboardedAt: { $lte: end } }),
    Merchant.countDocuments({ onboardedAt: { $lte: prevEnd } }),
    Merchant.countDocuments({ status: 'active', onboardedAt: { $lte: end } }),
    Customer.countDocuments({ joinedAt: { $lte: end } }),
    Customer.countDocuments({ joinedAt: { $lte: prevEnd } }),
    Customer.countDocuments({ joinedAt: { $gte: start, $lte: end } }),
    Customer.countDocuments({ joinedAt: { $gte: prevStart, $lte: prevEnd } }),
  ]);

  const ordersDelta = computePercentChange(currOrders.totalOrders, prevOrders.totalOrders);
  const valueDelta = computePercentChange(currOrders.gmvPaise, prevOrders.gmvPaise);
  const merchantsDelta = computePercentChange(totalMerchants, prevMerchants);
  const customersDelta = computePercentChange(totalCustomers, prevCustomers);
  const newCustomersDelta = computePercentChange(newCustomers, prevNewCustomers);
  const aovDelta = computePercentChange(
    currOrders.avgOrderValuePaise,
    prevOrders.avgOrderValuePaise
  );
  const successRateDelta = computePercentChange(currOrders.successRate, prevOrders.successRate);

  return {
    range: resolvedRange,
    period: {
      start,
      end,
      startIST: formatIST(start),
      endIST: formatIST(end),
    },
    totalOrders: currOrders.totalOrders,
    totalOrdersChange: formatPercentChange(ordersDelta),
    totalOrderValue: paiseToINR(currOrders.gmvPaise),
    orderValueChange: formatPercentChange(valueDelta),
    totalMerchants,
    activeMerchants,
    merchantsChange: formatPercentChange(merchantsDelta),
    totalCustomers,
    newCustomers,
    customersChange: formatPercentChange(customersDelta),
    avgOrderValue: paiseToINR(currOrders.avgOrderValuePaise),
    avgOrderValueChange: formatPercentChange(aovDelta),
    successRate: currOrders.successRate,
    successRateChange: formatPercentChange(successRateDelta),
    changes: {
      totalOrders: ordersDelta,
      totalOrderValue: valueDelta,
      totalMerchants: merchantsDelta,
      totalCustomers: customersDelta,
      newCustomers: newCustomersDelta,
      avgOrderValue: aovDelta,
      successRate: successRateDelta,
    },
  };
}

export async function getOrdersOverTime({ range = 'month', from, to } = {}) {
  const { range: resolvedRange, start, end, startIST, endIST } = getISTDateRange(range, from, to);
  const isHourly = resolvedRange === 'today';
  const dateFormat = isHourly ? '%Y-%m-%d %H' : '%Y-%m-%d';

  const buckets = await Order.aggregate([
    { $match: { createdAt: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: {
          $dateToString: {
            format: dateFormat,
            date: '$createdAt',
            timezone: IST_TZ,
          },
        },
        count: { $sum: 1 },
        valuePaise: {
          $sum: { $cond: [{ $eq: ['$status', 'Delivered'] }, '$amountPaise', 0] },
        },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const bucketMap = new Map(buckets.map((b) => [b._id, b]));
  const series = [];

  if (isHourly) {
    const baseDay = startIST.startOf('day');
    for (let hour = 0; hour < 24; hour++) {
      const slot = baseDay.add(hour, 'hour');
      const key = slot.format('YYYY-MM-DD HH');
      const hit = bucketMap.get(key);
      const count = hit?.count ?? 0;
      const value = paiseToINR(hit?.valuePaise ?? 0);
      const label = slot.format('HH:00');
      series.push({
        date: label,
        label,
        isoDate: slot.toISOString(),
        orders: count,
        count,
        value,
      });
    }
    return series;
  }

  let cursor = startIST.startOf('day');
  const lastDay = endIST.startOf('day');
  while (!cursor.isAfter(lastDay)) {
    const key = cursor.format('YYYY-MM-DD');
    const hit = bucketMap.get(key);
    const count = hit?.count ?? 0;
    const value = paiseToINR(hit?.valuePaise ?? 0);
    const label = resolvedRange === 'week' ? cursor.format('ddd') : cursor.format('DD MMM');
    series.push({
      date: label,
      label,
      isoDate: key,
      orders: count,
      count,
      value,
    });
    cursor = cursor.add(1, 'day');
  }

  return series;
}

export async function getTopMerchants({ range = 'month', from, to, limit = 5 } = {}) {
  const { start, end } = getISTDateRange(range, from, to);

  const rows = await Order.aggregate([
    {
      $match: {
        createdAt: { $gte: start, $lte: end },
        status: 'Delivered',
      },
    },
    {
      $group: {
        _id: '$merchant',
        orderCount: { $sum: 1 },
        salesPaise: { $sum: '$amountPaise' },
      },
    },
    { $sort: { salesPaise: -1 } },
    { $limit: limit },
    {
      $lookup: {
        from: 'merchants',
        localField: '_id',
        foreignField: '_id',
        as: 'merchantDoc',
      },
    },
    { $unwind: '$merchantDoc' },
    {
      $project: {
        _id: 0,
        merchantId: { $toString: '$_id' },
        businessName: '$merchantDoc.businessName',
        name: '$merchantDoc.businessName',
        ownerName: '$merchantDoc.name',
        category: '$merchantDoc.category',
        city: '$merchantDoc.city',
        orderCount: 1,
        salesPaise: 1,
      },
    },
  ]);

  return rows.map((row) => {
    const sales = paiseToINR(row.salesPaise);
    return {
      merchantId: row.merchantId,
      id: row.merchantId,
      businessName: row.businessName,
      name: row.businessName,
      ownerName: row.ownerName,
      category: row.category,
      city: row.city,
      orderCount: row.orderCount,
      sales,
      totalSales: sales,
    };
  });
}

export async function getPaymentMethods({ range = 'month', from, to } = {}) {
  const { start, end } = getISTDateRange(range, from, to);

  const rows = await Order.aggregate([
    { $match: { createdAt: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: '$paymentMethod',
        count: { $sum: 1 },
        valuePaise: { $sum: '$amountPaise' },
      },
    },
    { $sort: { count: -1 } },
  ]);

  const totalCount = rows.reduce((sum, r) => sum + r.count, 0);

  return rows.map((row) => ({
    paymentMethod: row._id,
    count: row.count,
    value: paiseToINR(row.valuePaise),
    percentage: totalCount > 0 ? Number(((row.count / totalCount) * 100).toFixed(1)) : 0,
  }));
}

export async function getStatusBreakdown({ range = 'month', from, to } = {}) {
  const { start, end } = getISTDateRange(range, from, to);

  const rows = await Order.aggregate([
    { $match: { createdAt: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        valuePaise: { $sum: '$amountPaise' },
      },
    },
  ]);

  const map = new Map(rows.map((r) => [r._id, r]));
  const totalCount = rows.reduce((sum, r) => sum + r.count, 0);

  return ORDER_STATUSES.map((status) => {
    const hit = map.get(status);
    const count = hit?.count ?? 0;
    return {
      status,
      name: status,
      count,
      value: paiseToINR(hit?.valuePaise ?? 0),
      percentage: totalCount > 0 ? Math.round((count / totalCount) * 100) : 0,
    };
  });
}

export async function getSalesByCity({ range = 'month', from, to, limit = 8 } = {}) {
  const { start, end } = getISTDateRange(range, from, to);

  const rows = await Order.aggregate([
    {
      $match: {
        createdAt: { $gte: start, $lte: end },
        status: 'Delivered',
      },
    },
    {
      $lookup: {
        from: 'customers',
        localField: 'customer',
        foreignField: '_id',
        as: 'customerDoc',
      },
    },
    { $unwind: '$customerDoc' },
    {
      $group: {
        _id: '$customerDoc.city',
        orderCount: { $sum: 1 },
        salesPaise: { $sum: '$amountPaise' },
      },
    },
    { $sort: { salesPaise: -1 } },
    { $limit: limit },
  ]);

  return rows.map((row) => {
    const salesINR = paiseToINR(row.salesPaise);
    const salesLakhs = Number((salesINR / 100000).toFixed(2));
    const meta = getCityMeta(row._id);

    return {
      city: row._id,
      sales: salesLakhs,
      salesINR,
      orderCount: row.orderCount,
      ...(meta ? { lat: meta.lat, lng: meta.lng, labelPosition: meta.labelPosition } : {}),
    };
  });
}

export async function getRecentOrders({ range = 'month', from, to, limit = 8 } = {}) {
  const { start, end } = getISTDateRange(range, from, to);

  const orders = await Order.find({ createdAt: { $gte: start, $lte: end } })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('customer', 'name email phone city')
    .populate('merchant', 'name businessName category city')
    .lean();

  return orders.map(serializeOrder);
}

export async function getSettlementSummary({ range = 'month', from, to } = {}) {
  const { range: resolvedRange, start, end } = getISTDateRange(range, from, to);

  const [deliveredAgg, refundedAgg] = await Promise.all([
    Order.aggregate([
      {
        $match: {
          createdAt: { $gte: start, $lte: end },
          status: 'Delivered',
        },
      },
      {
        $group: {
          _id: '$settlementStatus',
          count: { $sum: 1 },
          amountPaise: { $sum: '$amountPaise' },
        },
      },
    ]),
    Order.aggregate([
      {
        $match: {
          createdAt: { $gte: start, $lte: end },
          status: 'Refunded',
        },
      },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          amountPaise: { $sum: '$amountPaise' },
        },
      },
    ]),
  ]);

  const bySettlement = new Map(deliveredAgg.map((entry) => [entry._id, entry]));
  const settled = bySettlement.get('settled') || { count: 0, amountPaise: 0 };
  const unsettled = bySettlement.get('unsettled') || { count: 0, amountPaise: 0 };
  const refunded = refundedAgg[0] || { count: 0, amountPaise: 0 };

  return {
    range: resolvedRange,
    settledCount: settled.count,
    settledAmount: paiseToINR(settled.amountPaise),
    unsettledCount: unsettled.count,
    unsettledAmount: paiseToINR(unsettled.amountPaise),
    refundedCount: refunded.count,
    refundedAmount: paiseToINR(refunded.amountPaise),
    totalGross: paiseToINR(settled.amountPaise + unsettled.amountPaise),
  };
}
