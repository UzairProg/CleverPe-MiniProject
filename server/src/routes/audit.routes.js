import { Router } from 'express';
import { getAuditLogs } from '../controllers/audit.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { listAuditLogsSchema } from '../validators/audit.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validate(listAuditLogsSchema), getAuditLogs);

export default router;
