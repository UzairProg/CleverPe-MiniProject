import { Router } from 'express';
import auditRoutes from './audit.routes.js';
import authRoutes from './auth.routes.js';
import customerRoutes from './customer.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import healthRoutes from './health.routes.js';
import merchantRoutes from './merchant.routes.js';
import notificationRoutes from './notification.routes.js';
import orderRoutes from './order.routes.js';
import reportRoutes from './report.routes.js';
import searchRoutes from './search.routes.js';
import settingsRoutes from './settings.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/merchants', merchantRoutes);
router.use('/customers', customerRoutes);
router.use('/orders', orderRoutes);
router.use('/search', searchRoutes);
router.use('/reports', reportRoutes);
router.use('/notifications', notificationRoutes);
router.use('/settings', settingsRoutes);
router.use('/audit-logs', auditRoutes);

export default router;
