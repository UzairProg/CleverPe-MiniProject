import { Router } from 'express';
import * as reportController from '../controllers/report.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { settlementReportSchema } from '../validators/report.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/settlements', validate(settlementReportSchema), reportController.getSettlements);
router.get(
  '/settlement',
  validate(settlementReportSchema),
  reportController.downloadSettlementExcel
);
router.get(
  '/settlement/pdf',
  validate(settlementReportSchema),
  reportController.downloadSettlementPdf
);

export default router;
