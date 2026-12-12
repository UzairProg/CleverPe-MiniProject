import bcrypt from 'bcryptjs';
import ExcelJS from 'exceljs';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI =
  process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/cleverpe_admin_test';

const { default: app } = await import('../src/app.js');
const { Admin } = await import('../src/models/Admin.model.js');
const { AuditLog } = await import('../src/models/AuditLog.model.js');
const { Customer } = await import('../src/models/Customer.model.js');
const { Merchant } = await import('../src/models/Merchant.model.js');
const { Notification } = await import('../src/models/Notification.model.js');
const { Order } = await import('../src/models/Order.model.js');

let accessToken = '';
let refreshCookie = '';
let merchantWithOrdersId = '';
let deletableMerchantId = '';
let customerId = '';
let orderId = '';

beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  await Promise.all([
    Admin.deleteMany({}),
    Merchant.deleteMany({}),
    Customer.deleteMany({}),
    Order.deleteMany({}),
    AuditLog.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  const passwordHash = await bcrypt.hash('Admin@123', 10);
  await Admin.create({
    name: 'Test Admin',
    email: 'admin@teama.dev',
    phone: '+91 98200 12345',
    designation: 'Super Admin',
    passwordHash,
    role: 'super_admin',
  });

  await Notification.create([
    {
      title: 'Test Order Alert',
      type: 'Orders',
      message: 'New test order received.',
      read: false,
    },
    {
      title: 'System Batch Ready',
      type: 'System',
      message: 'Settlement batch ready.',
      read: false,
    },
  ]);

  const m1 = await Merchant.create({
    name: 'Rajesh Patil',
    businessName: 'FreshMart Test',
    email: 'freshmart@test.in',
    phone: '+919820100001',
    category: 'Grocery',
    city: 'Mumbai',
    state: 'Maharashtra',
    commissionRate: 2.5,
    status: 'active',
  });
  merchantWithOrdersId = String(m1._id);

  const c1 = await Customer.create({
    name: 'Aarav Mehta',
    phone: '+919820100002',
    email: 'aarav@test.in',
    city: 'Mumbai',
    state: 'Maharashtra',
  });
  customerId = String(c1._id);

  const o1 = await Order.create({
    orderId: 'ORD-2026-000001',
    customer: c1._id,
    merchant: m1._id,
    items: [{ name: 'Organic Rice', quantity: 2, unitPricePaise: 50000 }],
    amountPaise: 100000,
    paymentMethod: 'UPI',
    status: 'Delivered',
    settlementStatus: 'unsettled',
  });
  orderId = String(o1._id);
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
});

describe('CleverPe Admin API integration', () => {
  it('GET /api/health returns healthy status in IST', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.database).toBe('connected');
    expect(res.body.data.timestampIST).toBeTruthy();
  });

  it('rejects unauthenticated requests to protected routes', async () => {
    const res = await request(app).get('/api/dashboard/stats');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('logs in, fetches /me, rotates refresh token, and detects refresh token reuse', async () => {
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@teama.dev', password: 'Admin@123' });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.accessToken).toBeTruthy();
    expect(loginRes.body.data.admin.email).toBe('admin@teama.dev');

    const cookies = loginRes.headers['set-cookie'];
    expect(cookies).toBeDefined();
    const firstRefreshCookie = cookies[0].split(';')[0];
    accessToken = loginRes.body.data.accessToken;

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.email).toBe('admin@teama.dev');

    // Rotate refresh token
    const refreshRes = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', firstRefreshCookie);
    expect(refreshRes.status).toBe(200);
    const secondRefreshCookie = refreshRes.headers['set-cookie'][0].split(';')[0];
    expect(secondRefreshCookie).not.toBe(firstRefreshCookie);

    // Reuse old refresh token -> must revoke session
    const reuseRes = await request(app).post('/api/auth/refresh').set('Cookie', firstRefreshCookie);
    expect(reuseRes.status).toBe(401);

    // Newer token must also now be revoked
    const afterRevokeRes = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', secondRefreshCookie);
    expect(afterRevokeRes.status).toBe(401);

    // Re-login for remaining tests
    const relogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@teama.dev', password: 'Admin@123' });
    accessToken = relogin.body.data.accessToken;
    refreshCookie = relogin.headers['set-cookie'][0].split(';')[0];
  });

  it('supports Merchants CRUD, unsettled-order delete guard, and frontend payload shape', async () => {
    // Frontend-style payload (ownerName, businessType, uppercase status, no email)
    const createRes = await request(app)
      .post('/api/merchants')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        businessName: 'QuickShop',
        ownerName: 'Neha Desai',
        businessType: 'Electronics',
        city: 'Pune',
        commissionRate: 3,
        status: 'ACTIVE',
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.businessName).toBe('QuickShop');
    expect(createRes.body.data.ownerName).toBe('Neha Desai');
    deletableMerchantId = createRes.body.data.id;

    // List returns array in data (required by Merchants.jsx)
    const listRes = await request(app)
      .get('/api/merchants?q=FreshMart')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(listRes.status).toBe(200);
    expect(Array.isArray(listRes.body.data)).toBe(true);
    expect(listRes.body.data.length).toBe(1);

    // Get by id returns stats and 30-day sparkline
    const detailRes = await request(app)
      .get(`/api/merchants/${merchantWithOrdersId}`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.stats.gmv).toBe(1000);
    expect(detailRes.body.data.sparkline.length).toBe(30);

    // Blocked delete for merchant with unsettled orders
    const blockedDelete = await request(app)
      .delete(`/api/merchants/${merchantWithOrdersId}`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(blockedDelete.status).toBe(409);

    // Status update
    const statusRes = await request(app)
      .patch(`/api/merchants/${deletableMerchantId}/status`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ status: 'inactive' });
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data.status).toBe('inactive');

    // Allowed delete for merchant without unsettled orders
    const deleteRes = await request(app)
      .delete(`/api/merchants/${deletableMerchantId}`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(deleteRes.status).toBe(200);
  });

  it('supports Customers list, order history, and update', async () => {
    const listRes = await request(app)
      .get('/api/customers')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.customers[0].totalSpent).toBe(1000);
    expect(listRes.body.data.summary.totalOrders).toBe(1);

    const historyRes = await request(app)
      .get(`/api/customers/${customerId}/orders`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(historyRes.status).toBe(200);
    expect(historyRes.body.data.length).toBe(1);

    const updateRes = await request(app)
      .patch(`/api/customers/${customerId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ city: 'Pune' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.city).toBe('Pune');
  });

  it('supports Orders list, details, and item/amount recalculation on PATCH', async () => {
    const listRes = await request(app)
      .get('/api/orders?range=month')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data[0].orderNumber).toBe('ORD-2026-000001');
    expect(listRes.body.data[0].amount).toBe(1000);

    const patchRes = await request(app)
      .patch(`/api/orders/${orderId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        status: 'Delivered',
        items: [{ name: 'Organic Rice', quantity: 3, unitPrice: 500 }],
      });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.amount).toBe(1500);
  });

  it('returns Dashboard analytics, Global Search, ExcelJS/PDF reports, and Audit Logs', async () => {
    const [statsRes, timeRes, topMerchantsRes, statusRes, cityRes, searchRes, auditRes] =
      await Promise.all([
        request(app)
          .get('/api/dashboard/stats?range=month')
          .set('Authorization', `Bearer ${accessToken}`),
        request(app)
          .get('/api/dashboard/orders-over-time?range=today')
          .set('Authorization', `Bearer ${accessToken}`),
        request(app)
          .get('/api/dashboard/top-merchants?range=month&limit=5')
          .set('Authorization', `Bearer ${accessToken}`),
        request(app)
          .get('/api/dashboard/status-breakdown?range=month')
          .set('Authorization', `Bearer ${accessToken}`),
        request(app)
          .get('/api/dashboard/sales-by-city?range=month')
          .set('Authorization', `Bearer ${accessToken}`),
        request(app).get('/api/search?q=ORD-2026').set('Authorization', `Bearer ${accessToken}`),
        request(app).get('/api/audit-logs').set('Authorization', `Bearer ${accessToken}`),
      ]);

    expect(statsRes.status).toBe(200);
    expect(statsRes.body.data.totalOrderValue).toBe(1500);
    expect(timeRes.status).toBe(200);
    expect(timeRes.body.data.length).toBe(24);
    expect(topMerchantsRes.status).toBe(200);
    expect(topMerchantsRes.body.data[0].sales).toBe(1500);
    expect(statusRes.status).toBe(200);
    expect(cityRes.status).toBe(200);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.orders.length).toBe(1);
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.data.length).toBeGreaterThanOrEqual(4);

    // ExcelJS report binary check
    const excelRes = await request(app)
      .get('/api/reports/settlement?range=month')
      .set('Authorization', `Bearer ${accessToken}`)
      .responseType('blob');
    expect(excelRes.status).toBe(200);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(excelRes.body);
    expect(wb.getWorksheet('Summary')).toBeDefined();
    expect(wb.getWorksheet('Merchant Settlements').getCell('E2').value).toBe(1500);

    // Reports JSON settlements list (with standard and custom ranges)
    const settlementsJsonRes = await request(app)
      .get('/api/reports/settlements?range=month')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(settlementsJsonRes.status).toBe(200);
    expect(Array.isArray(settlementsJsonRes.body.data.settlements)).toBe(true);
    expect(settlementsJsonRes.body.data.settlements[0].merchantName).toBe('FreshMart Test');
    expect(settlementsJsonRes.body.data.settlements[0].gross).toBe(1500);
    expect(settlementsJsonRes.body.data.settlements[0].status).toBe('Pending');

    const todayStr = new Date().toISOString().slice(0, 10);
    const customRangeRes = await request(app)
      .get(`/api/reports/settlements?range=custom&from=${todayStr}&to=${todayStr}`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(customRangeRes.status).toBe(200);

    // PDF report binary check
    const pdfRes = await request(app)
      .get('/api/reports/settlement/pdf?range=month')
      .set('Authorization', `Bearer ${accessToken}`)
      .responseType('blob');
    expect(pdfRes.status).toBe(200);
    expect(Buffer.from(pdfRes.body).subarray(0, 4).toString()).toBe('%PDF');

    // Notifications endpoints
    const notifListRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(notifListRes.status).toBe(200);
    expect(Array.isArray(notifListRes.body.data)).toBe(true);
    expect(notifListRes.body.data.length).toBeGreaterThanOrEqual(2);

    const firstNotifId = notifListRes.body.data[0].id;
    const markOneRes = await request(app)
      .patch(`/api/notifications/${firstNotifId}/read`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(markOneRes.status).toBe(200);
    expect(markOneRes.body.data.read).toBe(true);

    const markAllRes = await request(app)
      .patch('/api/notifications/read-all')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(markAllRes.status).toBe(200);

    // Settings endpoints
    const profileRes = await request(app)
      .patch('/api/settings/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'Team A Lead', phone: '+91 98200 99999', designation: 'Lead Admin' });
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.data.name).toBe('Team A Lead');

    const getPrefsRes = await request(app)
      .get('/api/settings/notifications')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(getPrefsRes.status).toBe(200);
    expect(getPrefsRes.body.data.email).toBe(true);

    const putPrefsRes = await request(app)
      .put('/api/settings/notifications')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ email: false, customers: true });
    expect(putPrefsRes.status).toBe(200);
    expect(putPrefsRes.body.data.email).toBe(false);
    expect(putPrefsRes.body.data.customers).toBe(true);

    const changePwdRes = await request(app)
      .patch('/api/settings/password')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ currentPassword: 'Admin@123', newPassword: 'NewPassword@123' });
    expect(changePwdRes.status).toBe(200);

    // Password recovery flow
    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'admin@teama.dev' });
    expect(forgotRes.status).toBe(200);
    expect(forgotRes.body.data.devResetToken).toBeTruthy();

    const resetRes = await request(app)
      .post('/api/auth/reset-password')
      .send({ token: forgotRes.body.data.devResetToken, password: 'Admin@123' });
    expect(resetRes.status).toBe(200);

    const reloginAfterReset = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@teama.dev', password: 'Admin@123' });
    expect(reloginAfterReset.status).toBe(200);

    // Logout
    const logoutRes = await request(app).post('/api/auth/logout').set('Cookie', refreshCookie);
    expect(logoutRes.status).toBe(200);
  });
});
