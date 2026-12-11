import { formatINR, paiseToINR } from './currency.js';

export function serializeMerchant(merchant) {
  if (!merchant) return null;
  const raw = typeof merchant.toObject === 'function' ? merchant.toObject() : merchant;
  const id = String(raw._id || raw.id);

  return {
    _id: id,
    id,
    name: raw.name,
    ownerName: raw.name,
    businessName: raw.businessName,
    email: raw.email ?? '',
    phone: raw.phone ?? '',
    category: raw.category,
    businessType: raw.category,
    city: raw.city,
    state: raw.state ?? '',
    gstin: raw.gstin ?? '',
    GSTIN: raw.gstin ?? '',
    commissionRate: raw.commissionRate,
    status: raw.status,
    onboardedAt: raw.onboardedAt,
    settlementBank: raw.settlementBank ?? { accountHolderName: '', accountLast4: '' },
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

export function serializeCustomer(customer) {
  if (!customer) return null;
  const raw = typeof customer.toObject === 'function' ? customer.toObject() : customer;
  const id = String(raw._id || raw.id);

  return {
    _id: id,
    id,
    name: raw.name,
    phone: raw.phone,
    email: raw.email ?? '',
    city: raw.city,
    state: raw.state ?? '',
    joinedAt: raw.joinedAt,
    joinedDate: raw.joinedAt,
    isBlocked: Boolean(raw.isBlocked),
    ...(raw.orderCount !== undefined
      ? { orderCount: raw.orderCount, totalOrders: raw.orderCount }
      : {}),
    ...(raw.totalSpentPaise !== undefined
      ? {
          totalSpent: paiseToINR(raw.totalSpentPaise),
          totalSpentFormatted: formatINR(raw.totalSpentPaise),
        }
      : {}),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

export function serializeOrder(order) {
  if (!order) return null;
  const raw = typeof order.toObject === 'function' ? order.toObject() : order;
  const id = String(raw._id || raw.id);

  const customerObj =
    raw.customer && typeof raw.customer === 'object' && raw.customer._id
      ? {
          _id: String(raw.customer._id),
          id: String(raw.customer._id),
          name: raw.customer.name,
          email: raw.customer.email ?? '',
          phone: raw.customer.phone ?? '',
          city: raw.customer.city ?? '',
        }
      : raw.customer
        ? String(raw.customer)
        : null;

  const merchantObj =
    raw.merchant && typeof raw.merchant === 'object' && raw.merchant._id
      ? {
          _id: String(raw.merchant._id),
          id: String(raw.merchant._id),
          name: raw.merchant.name,
          ownerName: raw.merchant.name,
          businessName: raw.merchant.businessName,
          category: raw.merchant.category,
          businessType: raw.merchant.category,
          city: raw.merchant.city ?? '',
        }
      : raw.merchant
        ? String(raw.merchant)
        : null;

  const items = Array.isArray(raw.items)
    ? raw.items.map((item) => {
        const unitPrice = paiseToINR(item.unitPricePaise);
        return {
          ...(item._id ? { _id: String(item._id) } : {}),
          name: item.name,
          quantity: item.quantity,
          qty: item.quantity,
          unitPrice,
          price: unitPrice,
        };
      })
    : [];

  const amount = paiseToINR(raw.amountPaise);

  return {
    _id: id,
    id,
    orderId: raw.orderId,
    orderNumber: raw.orderId,
    customer: customerObj,
    customerName: typeof customerObj === 'object' && customerObj ? customerObj.name : undefined,
    customerEmail: typeof customerObj === 'object' && customerObj ? customerObj.email : undefined,
    customerPhone: typeof customerObj === 'object' && customerObj ? customerObj.phone : undefined,
    customerCity: typeof customerObj === 'object' && customerObj ? customerObj.city : undefined,
    merchant: merchantObj,
    merchantName:
      typeof merchantObj === 'object' && merchantObj
        ? merchantObj.businessName || merchantObj.name
        : undefined,
    merchantCategory:
      typeof merchantObj === 'object' && merchantObj ? merchantObj.category : undefined,
    items,
    amount,
    totalAmount: amount,
    amountFormatted: formatINR(raw.amountPaise),
    paymentMethod: raw.paymentMethod,
    status: raw.status,
    settlementStatus: raw.settlementStatus,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}
