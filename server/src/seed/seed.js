import bcrypt from 'bcryptjs';
import { fakerEN_IN as faker } from '@faker-js/faker';
import { connectDB, disconnectDB } from '../config/db.js';
import { Admin } from '../models/Admin.model.js';
import { AuditLog } from '../models/AuditLog.model.js';
import { Customer } from '../models/Customer.model.js';
import { Merchant } from '../models/Merchant.model.js';
import { Notification } from '../models/Notification.model.js';
import { Order } from '../models/Order.model.js';
import { INDIAN_CITIES } from '../utils/cities.js';
import { IST_TZ, nowIST } from '../utils/dateRange.js';

const SEED_VALUE = 20260401;
const TOTAL_MERCHANTS = 60;
const TOTAL_CUSTOMERS = 800;
const TOTAL_ORDERS = 8000;

const CATEGORY_CATALOG = {
  Electronics: [
    { name: 'Wireless Noise-Cancelling Headphones', min: 2499, max: 14999 },
    { name: '4K Smart LED TV 43"', min: 22999, max: 44999 },
    { name: 'Mechanical Gaming Keyboard', min: 2999, max: 8999 },
    { name: '20000mAh Fast Power Bank', min: 1499, max: 3499 },
    { name: 'Smartwatch AMOLED Pro', min: 3999, max: 16999 },
  ],
  Furniture: [
    { name: 'Ergonomic Mesh Office Chair', min: 6500, max: 18500 },
    { name: 'Solid Sheesham Study Desk', min: 8900, max: 24500 },
    { name: '3-Seater Fabric Sofa', min: 18900, max: 48000 },
    { name: 'Modular Bookshelf', min: 4500, max: 12900 },
  ],
  Travel: [
    { name: 'Domestic Round-Trip Flight Voucher', min: 5500, max: 18500 },
    { name: 'Weekend Heritage Resort Stay', min: 6900, max: 26000 },
    { name: 'Hard-Shell Cabin Trolley 55cm', min: 3200, max: 8500 },
  ],
  Fashion: [
    { name: 'Handloom Cotton Kurta Set', min: 1199, max: 3499 },
    { name: 'Running Sneakers AirMax', min: 2299, max: 6499 },
    { name: 'Slim-Fit Denim Jeans', min: 1299, max: 3299 },
    { name: 'Leather Crossbody Tote', min: 1899, max: 4999 },
  ],
  Grocery: [
    { name: 'Organic Basmati Rice (5 kg)', min: 540, max: 980 },
    { name: 'Cold-Pressed Groundnut Oil (2 L)', min: 480, max: 760 },
    { name: 'Kashmiri Almonds & Walnuts Pack', min: 620, max: 1350 },
    { name: 'Artisanal Filter Coffee & Tea Combo', min: 390, max: 890 },
  ],
  Pharmacy: [
    { name: 'Daily Multivitamin & Omega-3 Pack', min: 350, max: 950 },
    { name: 'Digital Blood Pressure Monitor', min: 1100, max: 2200 },
    { name: 'Ayurvedic Immunity Syrup', min: 220, max: 540 },
    { name: 'First-Aid & Antiseptic Kit', min: 260, max: 680 },
  ],
  Restaurant: [
    { name: 'Family Biryani & Kebab Feast', min: 680, max: 1650 },
    { name: 'Artisan Wood-Fired Pizza Combo', min: 520, max: 1290 },
    { name: 'South Indian Tiffin Platter', min: 290, max: 740 },
  ],
  Education: [
    { name: 'Full-Stack Engineering Bootcamp Pass', min: 4999, max: 19999 },
    { name: 'UPSC & Aptitude Test Series', min: 1999, max: 6499 },
    { name: 'Data Analytics Certification Bundle', min: 3499, max: 12999 },
  ],
  'Home & Living': [
    { name: 'Cotton Percale Bedsheet Set', min: 1299, max: 3499 },
    { name: 'Ceramic Dinnerware 18-Piece Set', min: 2199, max: 5999 },
    { name: 'HEPA Air Purifier Filter Unit', min: 4999, max: 13999 },
  ],
  Books: [
    { name: 'System Design & Architecture Box Set', min: 899, max: 2499 },
    { name: 'Indian History Collector Edition', min: 650, max: 1899 },
    { name: 'Clean Code & Pragmatic Bundle', min: 999, max: 2799 },
  ],
  'Food & Beverage': [
    { name: 'Cold-Brew & Gourmet Cookies Hamper', min: 450, max: 1299 },
    { name: 'Assorted Dry Fruit Mithai Box', min: 650, max: 1999 },
    { name: 'Organic Honey & Granola Pack', min: 399, max: 999 },
  ],
  'Sports & Fitness': [
    { name: 'Adjustable Cast-Iron Dumbbell Pair', min: 1999, max: 6499 },
    { name: 'Pro TPE Yoga Mat & Resistance Bands', min: 899, max: 2499 },
    { name: 'Kashmir Willow Cricket Bat', min: 1899, max: 5499 },
  ],
};

const CATEGORIES = Object.keys(CATEGORY_CATALOG);

const STATE_GST_PREFIX = {
  Maharashtra: '27',
  Delhi: '07',
  Karnataka: '29',
  Telangana: '36',
  'Tamil Nadu': '33',
  'West Bengal': '19',
  Gujarat: '24',
  Rajasthan: '08',
  'Uttar Pradesh': '09',
  Kerala: '32',
  Chandigarh: '04',
  'Madhya Pradesh': '23',
};

const CITY_WEIGHTS = [
  18, // Mumbai
  15, // Delhi
  14, // Bengaluru
  10, // Hyderabad
  10, // Pune
  8, // Chennai
  6, // Kolkata
  5, // Ahmedabad
  3, // Jaipur
  3, // Surat
  2, // Lucknow
  2, // Kochi
  1.5, // Chandigarh
  1.5, // Indore
  1, // Nagpur
];

function pickWeighted(items, weights) {
  const total = weights.reduce((acc, w) => acc + w, 0);
  let target = faker.number.float({ min: 0, max: total });
  for (let i = 0; i < items.length; i++) {
    target -= weights[i];
    if (target <= 0) return items[i];
  }
  return items[items.length - 1];
}

function makeGSTIN(stateName) {
  const code = STATE_GST_PREFIX[stateName] || '27';
  const pan =
    faker.string.alpha({ length: 5, casing: 'upper' }) +
    faker.string.numeric(4) +
    faker.string.alpha({ length: 1, casing: 'upper' });
  return `${code}${pan}1Z${faker.string.alphanumeric({ length: 1, casing: 'upper' })}`;
}

function makeIndianPhone(index) {
  const prefixes = ['98', '99', '97', '96', '91', '90', '88', '87', '70'];
  const prefix = prefixes[index % prefixes.length];
  const tail = String(10000000 + index * 9721 + faker.number.int({ min: 0, max: 8999 })).slice(-8);
  return `+91${prefix}${tail}`;
}

function generateOrderTimestamp(index, total, now) {
  // Guarantee ~110 orders fall today (up to current IST minute) and ~650 this week
  if (index < 110) {
    const startOfToday = now.startOf('day');
    const elapsedMinutes = Math.max(5, now.diff(startOfToday, 'minute'));
    const minuteOffset = faker.number.int({ min: 0, max: elapsedMinutes });
    return startOfToday.add(minuteOffset, 'minute').toDate();
  }

  // Remaining ~7890 orders spread over past 89 days with upward growth trend + weekday/evening peaks
  const u = faker.number.float({ min: 0, max: 1 });
  // Slight skew toward recent days (pow < 1 puts more mass near 0 days ago)
  const daysAgo = Math.floor(Math.pow(u, 1.28) * 89) + 1;
  let candidateDay = now.subtract(daysAgo, 'day').startOf('day');

  // Weekday boost: if weekend, 35% chance to shift to nearest Friday/Monday for weekday peak
  const dow = candidateDay.day();
  if ((dow === 0 || dow === 6) && faker.number.float({ min: 0, max: 1 }) < 0.35) {
    candidateDay = candidateDay.subtract(dow === 0 ? 2 : 1, 'day');
  }

  // Evening peak hours (18-22 IST) vs daytime (10-17 IST) vs off-peak
  const hourWeights = [
    1, 1, 0.5, 0.5, 0.5, 1, 2, 3, 4, 5, 6, 7, 7, 6, 6, 7, 8, 9, 11, 12, 11, 8, 5, 3,
  ];
  const hours = Array.from({ length: 24 }, (_, h) => h);
  const hour = pickWeighted(hours, hourWeights);
  const minute = faker.number.int({ min: 0, max: 59 });
  const second = faker.number.int({ min: 0, max: 59 });

  return candidateDay.tz(IST_TZ).hour(hour).minute(minute).second(second).toDate();
}

function buildOrderItems(category, paymentMethod) {
  const catalog = CATEGORY_CATALOG[category] || CATEGORY_CATALOG.Grocery;
  const itemCount = faker.number.int({ min: 1, max: 3 });
  const items = [];
  let totalPaise = 0;

  for (let i = 0; i < itemCount; i++) {
    const product = faker.helpers.arrayElement(catalog);
    const quantity = faker.number.int({ min: 1, max: 2 });
    const priceINR = faker.number.int({ min: product.min, max: product.max });
    const unitPricePaise = priceINR * 100;
    items.push({ name: product.name, quantity, unitPricePaise });
    totalPaise += quantity * unitPricePaise;
  }

  // EMI orders are mostly over ₹5,000 (500,000 paise)
  if (
    paymentMethod === 'EMI' &&
    totalPaise < 500000 &&
    faker.number.float({ min: 0, max: 1 }) < 0.92
  ) {
    const targetINR = faker.number.int({ min: 5500, max: 28000 });
    const unitPricePaise = targetINR * 100;
    items[0] = {
      name: `${items[0].name} (EMI Bundle)`,
      quantity: 1,
      unitPricePaise,
    };
    totalPaise = items.reduce((sum, it) => sum + it.quantity * it.unitPricePaise, 0);
  }

  return { items, amountPaise: totalPaise };
}

async function seed() {
  faker.seed(SEED_VALUE);
  await connectDB();

  console.log('🧹 Clearing existing collections...');
  await Promise.all([
    Admin.deleteMany({}),
    Merchant.deleteMany({}),
    Customer.deleteMany({}),
    Order.deleteMany({}),
    AuditLog.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  const now = nowIST();

  // 1. Admin
  const passwordHash = await bcrypt.hash('Admin@123', 12);
  const seededAdmin = await Admin.create({
    name: 'Team A Super Admin',
    email: 'admin@teama.dev',
    phone: '+91 98200 12345',
    designation: 'Super Admin',
    isActive: true,
    passwordHash,
    role: 'super_admin',
    notificationPreferences: {
      email: true,
      orders: true,
      merchants: true,
      customers: false,
      system: true,
    },
  });

  // 2. Merchants (60)
  const merchantDocs = [];
  const usedEmails = new Set();
  const businessSuffixes = [
    'Mart',
    'Hub',
    'Store',
    'Express',
    'Direct',
    'Bazaar',
    'Point',
    'Works',
    'Kart',
    'Plaza',
  ];

  for (let i = 0; i < TOTAL_MERCHANTS; i++) {
    const cityMeta = pickWeighted(INDIAN_CITIES, CITY_WEIGHTS);
    const category = CATEGORIES[i % CATEGORIES.length];
    const ownerName = faker.person.fullName();
    const baseWord =
      faker.company
        .name()
        .split(/[\s,&-]+/)[0]
        .replace(/[^a-zA-Z]/g, '') || 'Apex';
    const businessName = `${baseWord}${businessSuffixes[i % businessSuffixes.length]} ${i + 1}`;
    let email = `merchant${i + 1}.${baseWord.toLowerCase()}@cleverpe.in`;
    while (usedEmails.has(email)) {
      email = `merchant${i + 1}_${faker.string.alphanumeric(4).toLowerCase()}@cleverpe.in`;
    }
    usedEmails.add(email);

    const statusRoll = faker.number.float({ min: 0, max: 1 });
    const status = statusRoll < 0.85 ? 'active' : statusRoll < 0.95 ? 'inactive' : 'suspended';

    // Spread onboardedAt so ~90% existed > 30 days ago and ~10% joined in last 30 days
    const onboardDaysAgo =
      i < 54 ? faker.number.int({ min: 35, max: 360 }) : faker.number.int({ min: 2, max: 28 });

    merchantDocs.push({
      name: ownerName,
      businessName,
      email,
      phone: makeIndianPhone(i + 100),
      category,
      city: cityMeta.city,
      state: cityMeta.state,
      gstin: makeGSTIN(cityMeta.state),
      commissionRate: Number(faker.number.float({ min: 1.5, max: 3.5 }).toFixed(2)),
      status,
      onboardedAt: now.subtract(onboardDaysAgo, 'day').toDate(),
      settlementBank: {
        accountHolderName: ownerName,
        accountLast4: faker.string.numeric(4),
      },
    });
  }

  const merchants = await Merchant.insertMany(merchantDocs);

  // Long-tail weights: top 10 merchants carry ~50% of traffic
  const merchantWeights = merchants.map((_, idx) => {
    if (idx < 10) return 5.0; // 10 * 5 = 50
    return 50 / (TOTAL_MERCHANTS - 10); // 50 * 1.0 = 50
  });

  // 3. Customers (800 across 15 cities)
  const customerDocs = [];
  for (let i = 0; i < TOTAL_CUSTOMERS; i++) {
    const cityMeta = pickWeighted(INDIAN_CITIES, CITY_WEIGHTS);
    const fullName = faker.person.fullName();
    const cleanSlug = fullName
      .toLowerCase()
      .replace(/[^a-z]/g, '.')
      .replace(/\.+/g, '.');
    const joinedDaysAgo =
      i < 640
        ? faker.number.int({ min: 31, max: 365 })
        : i < 760
          ? faker.number.int({ min: 7, max: 30 })
          : faker.number.int({ min: 0, max: 6 });

    customerDocs.push({
      name: fullName,
      phone: makeIndianPhone(i + 2000),
      email: `${cleanSlug}.${i + 1}@example.in`,
      city: cityMeta.city,
      state: cityMeta.state,
      joinedAt: now.subtract(joinedDaysAgo, 'day').toDate(),
      isBlocked: faker.number.float({ min: 0, max: 1 }) < 0.03,
    });
  }

  const customers = await Customer.insertMany(customerDocs);

  // 4. Orders (8,000 over last 90 days)
  const paymentMethods = ['UPI', 'Card', 'EMI', 'Netbanking', 'Wallet'];
  const paymentWeights = [55, 20, 12, 8, 5];

  const orderStatuses = ['Delivered', 'Placed', 'Confirmed', 'Cancelled', 'Refunded'];
  const statusWeights = [80, 6, 5, 5, 4];

  const rawOrders = [];
  for (let i = 0; i < TOTAL_ORDERS; i++) {
    const merchant = pickWeighted(merchants, merchantWeights);
    const customer = customers[faker.number.int({ min: 0, max: customers.length - 1 })];
    const paymentMethod = pickWeighted(paymentMethods, paymentWeights);
    const status = pickWeighted(orderStatuses, statusWeights);
    const createdAt = generateOrderTimestamp(i, TOTAL_ORDERS, now);
    const { items, amountPaise } = buildOrderItems(merchant.category, paymentMethod);

    const ageDays = now.diff(createdAt, 'day');
    const settlementStatus =
      status === 'Delivered' && ageDays >= 3 && faker.number.float({ min: 0, max: 1 }) < 0.85
        ? 'settled'
        : 'unsettled';

    rawOrders.push({
      customer: customer._id,
      merchant: merchant._id,
      items,
      amountPaise,
      paymentMethod,
      status,
      settlementStatus,
      createdAt,
      updatedAt: createdAt,
    });
  }

  // Sort chronologically so orderId sequence matches timestamps
  rawOrders.sort((a, b) => a.createdAt - b.createdAt);
  const year = now.year();
  const orderDocs = rawOrders.map((order, idx) => ({
    ...order,
    orderId: `ORD-${year}-${String(idx + 1).padStart(6, '0')}`,
  }));

  await Order.insertMany(orderDocs, { ordered: false });

  // 5. Notifications (14 realistic alerts across Orders, Merchants, System)
  const latestOrders = await Order.find()
    .sort({ createdAt: -1 })
    .limit(6)
    .populate('merchant', 'businessName name city')
    .lean();

  const notifMerchants = merchants.slice(0, 5);
  const notificationSeeds = [
    {
      title: `New High-Value Order #${latestOrders[0]?.orderId || 'ORD-2026-008000'}`,
      type: 'Orders',
      message: `${latestOrders[0]?.merchant?.businessName || notifMerchants[0].businessName} received a ₹${Math.round((latestOrders[0]?.amountPaise || 2480000) / 100).toLocaleString('en-IN')} order in ${latestOrders[0]?.merchant?.city || 'Mumbai'}.`,
      read: false,
      createdAt: now.subtract(2, 'minute').toDate(),
    },
    {
      title: 'New Merchant Registered',
      type: 'Merchants',
      message: `${notifMerchants[1].businessName} (${notifMerchants[1].name}) completed onboarding for ${notifMerchants[1].city}.`,
      read: false,
      createdAt: now.subtract(18, 'minute').toDate(),
    },
    {
      title: 'Settlement Batch #STL-412 Completed',
      type: 'System',
      message: '₹14,62,000 settled across 48 active merchants with zero gateway failures.',
      read: false,
      createdAt: now.subtract(1, 'hour').toDate(),
    },
    {
      title: 'Commission Rate Updated',
      type: 'Merchants',
      message: `${notifMerchants[2].businessName} (${notifMerchants[2].city}) commission adjusted to ${notifMerchants[2].commissionRate}% by Super Admin.`,
      read: false,
      createdAt: now.subtract(3, 'hour').toDate(),
    },
    {
      title: 'Order Cancellation Spike Alert',
      type: 'Orders',
      message: `${notifMerchants[3].businessName} recorded 4 order cancellations in ${notifMerchants[3].city} over the last 24 hours.`,
      read: true,
      createdAt: now.subtract(1, 'day').hour(16).minute(15).toDate(),
    },
    {
      title: 'Weekly Settlement Summary Ready',
      type: 'System',
      message:
        'This week’s GST & gateway fee settlement report is available for Excel & PDF download in Reports.',
      read: true,
      createdAt: now.subtract(1, 'day').hour(9).minute(0).toDate(),
    },
    {
      title: 'Merchant Status Changed',
      type: 'Merchants',
      message: `${notifMerchants[4].businessName} (${notifMerchants[4].city}) status reviewed during compliance audit.`,
      read: true,
      createdAt: now.subtract(2, 'day').hour(14).minute(30).toDate(),
    },
    {
      title: `Refund Processed #${latestOrders[1]?.orderId || 'ORD-2026-007999'}`,
      type: 'Orders',
      message: `Refund of ₹${Math.round((latestOrders[1]?.amountPaise || 340000) / 100).toLocaleString('en-IN')} completed via UPI for ${latestOrders[1]?.merchant?.businessName || notifMerchants[0].businessName}.`,
      read: true,
      createdAt: now.subtract(2, 'day').hour(11).minute(10).toDate(),
    },
    {
      title: 'Daily UPI Gateway Health Check',
      type: 'System',
      message: 'UPI & Card payment rails maintained 99.94% uptime over the past 24 hours (IST).',
      read: true,
      createdAt: now.subtract(3, 'day').hour(18).minute(45).toDate(),
    },
    {
      title: 'KYC Verification Approved',
      type: 'Merchants',
      message: `GSTIN ${notifMerchants[0].gstin} verified for ${notifMerchants[0].businessName}.`,
      read: true,
      createdAt: now.subtract(4, 'day').hour(12).minute(20).toDate(),
    },
    {
      title: `EMI Order Confirmed #${latestOrders[2]?.orderId || 'ORD-2026-007998'}`,
      type: 'Orders',
      message: `High-ticket EMI order confirmed at ${latestOrders[2]?.merchant?.businessName || notifMerchants[1].businessName}.`,
      read: true,
      createdAt: now.subtract(5, 'day').hour(15).minute(5).toDate(),
    },
    {
      title: 'Monthly Ledger Reconciliation Complete',
      type: 'System',
      message:
        'All IST calendar boundaries and paise-level order totals reconciled across 60 merchants.',
      read: true,
      createdAt: now.subtract(6, 'day').hour(10).minute(0).toDate(),
    },
  ];
  await Notification.insertMany(notificationSeeds);

  // 6. Seed initial AuditLog trail
  await AuditLog.insertMany([
    {
      admin: seededAdmin._id,
      adminName: seededAdmin.name,
      adminEmail: seededAdmin.email,
      action: 'create',
      entity: 'Merchant',
      entityId: String(notifMerchants[0]._id),
      summary: `Onboarded merchant "${notifMerchants[0].businessName}"`,
      changes: { status: { from: null, to: notifMerchants[0].status } },
      createdAt: now.subtract(3, 'day').toDate(),
    },
    {
      admin: seededAdmin._id,
      adminName: seededAdmin.name,
      adminEmail: seededAdmin.email,
      action: 'update',
      entity: 'Merchant',
      entityId: String(notifMerchants[2]._id),
      summary: `Verified GSTIN and commission rate for "${notifMerchants[2].businessName}"`,
      changes: { commissionRate: { from: 2.0, to: notifMerchants[2].commissionRate } },
      createdAt: now.subtract(1, 'day').toDate(),
    },
    {
      admin: seededAdmin._id,
      adminName: seededAdmin.name,
      adminEmail: seededAdmin.email,
      action: 'update',
      entity: 'Order',
      entityId: String(latestOrders[0]?._id || notifMerchants[0]._id),
      summary: `Reviewed high-value order "${latestOrders[0]?.orderId || 'ORD-2026-008000'}"`,
      changes: { status: { from: 'Confirmed', to: latestOrders[0]?.status || 'Delivered' } },
      createdAt: now.subtract(2, 'hour').toDate(),
    },
  ]);

  // Sample documents and counts
  const [
    adminCount,
    merchantCount,
    customerCount,
    orderCount,
    notificationCount,
    auditCount,
    sampleMerchant,
    sampleOrder,
  ] = await Promise.all([
    Admin.countDocuments(),
    Merchant.countDocuments(),
    Customer.countDocuments(),
    Order.countDocuments(),
    Notification.countDocuments(),
    AuditLog.countDocuments(),
    Merchant.findOne().lean(),
    Order.findOne()
      .sort({ createdAt: -1 })
      .populate('merchant', 'businessName')
      .populate('customer', 'name')
      .lean(),
  ]);

  console.log('\n✅ Seed completed successfully!');
  console.log({
    admins: adminCount,
    merchants: merchantCount,
    customers: customerCount,
    orders: orderCount,
    notifications: notificationCount,
    auditLogs: auditCount,
  });
  console.log(`Demo Admin: ${seededAdmin.email} / Admin@123`);
  console.log('Sample Merchant:', {
    id: String(sampleMerchant._id),
    businessName: sampleMerchant.businessName,
    category: sampleMerchant.category,
    city: sampleMerchant.city,
    commissionRate: sampleMerchant.commissionRate,
  });
  console.log('Latest Order:', {
    orderId: sampleOrder.orderId,
    merchant: sampleOrder.merchant?.businessName,
    customer: sampleOrder.customer?.name,
    amountPaise: sampleOrder.amountPaise,
    paymentMethod: sampleOrder.paymentMethod,
    status: sampleOrder.status,
    createdAt: sampleOrder.createdAt,
  });

  await disconnectDB();
}

seed().catch(async (err) => {
  console.error('❌ Seed failed:', err);
  await disconnectDB();
  process.exit(1);
});
