import { Router } from 'express';
import * as dashboardController from '../controllers/dashboard.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { dashboardRangeSchema } from '../validators/dashboard.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/summary', validate(dashboardRangeSchema), dashboardController.getSummary);
router.get('/stats', validate(dashboardRangeSchema), dashboardController.getSummary);
router.get(
  '/orders-over-time',
  validate(dashboardRangeSchema),
  dashboardController.getOrdersOverTime
);
router.get('/top-merchants', validate(dashboardRangeSchema), dashboardController.getTopMerchants);
router.get(
  '/payment-methods',
  validate(dashboardRangeSchema),
  dashboardController.getPaymentMethods
);
router.get(
  '/status-breakdown',
  validate(dashboardRangeSchema),
  dashboardController.getStatusBreakdown
);
router.get('/top-cities', validate(dashboardRangeSchema), dashboardController.getSalesByCity);
router.get('/sales-by-city', validate(dashboardRangeSchema), dashboardController.getSalesByCity);
router.get('/recent-orders', validate(dashboardRangeSchema), dashboardController.getRecentOrders);
router.get(
  '/settlement-summary',
  validate(dashboardRangeSchema),
  dashboardController.getSettlementSummary
);

export default router;
