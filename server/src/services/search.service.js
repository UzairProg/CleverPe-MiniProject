import { Customer } from '../models/Customer.model.js';
import { Merchant } from '../models/Merchant.model.js';
import { Order } from '../models/Order.model.js';
import { escapeRegex } from '../utils/queryHelpers.js';
import { serializeCustomer, serializeMerchant, serializeOrder } from '../utils/serializers.js';

/**
 * Global command-palette search across merchants, customers, and orders (top 5 each).
 */
export async function globalSearch(q = '') {
  const term = String(q).trim();
  if (!term) {
    return { merchants: [], customers: [], orders: [] };
  }

  const regex = new RegExp(escapeRegex(term), 'i');

  const [merchants, customers] = await Promise.all([
    Merchant.find({
      $or: [
        { businessName: regex },
        { name: regex },
        { email: regex },
        { phone: regex },
        { gstin: regex },
        { city: regex },
      ],
    })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Customer.find({
      $or: [{ name: regex }, { phone: regex }, { email: regex }, { city: regex }],
    })
      .sort({ joinedAt: -1 })
      .limit(5)
      .lean(),
  ]);

  const orderOrClauses = [{ orderId: regex }];
  if (customers.length > 0) {
    orderOrClauses.push({ customer: { $in: customers.map((c) => c._id) } });
  }
  if (merchants.length > 0) {
    orderOrClauses.push({ merchant: { $in: merchants.map((m) => m._id) } });
  }

  const orders = await Order.find({ $or: orderOrClauses })
    .sort({ createdAt: -1 })
    .limit(5)
    .populate('customer', 'name email phone city')
    .populate('merchant', 'name businessName category city')
    .lean();

  return {
    merchants: merchants.map(serializeMerchant),
    customers: customers.map(serializeCustomer),
    orders: orders.map(serializeOrder),
  };
}
