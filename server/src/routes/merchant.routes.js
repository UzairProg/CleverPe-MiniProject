import { Router } from 'express';
import * as merchantController from '../controllers/merchant.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  createMerchantSchema,
  listMerchantsSchema,
  merchantIdParamSchema,
  updateMerchantSchema,
  updateMerchantStatusSchema,
} from '../validators/merchant.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validate(listMerchantsSchema), merchantController.listMerchants);
router.get('/export', validate(listMerchantsSchema), merchantController.exportMerchants);
router.get('/:id', validate(merchantIdParamSchema), merchantController.getMerchantById);
router.post('/', validate(createMerchantSchema), merchantController.createMerchant);
router.patch('/:id', validate(updateMerchantSchema), merchantController.updateMerchant);
router.put('/:id', validate(updateMerchantSchema), merchantController.updateMerchant);
router.patch(
  '/:id/status',
  validate(updateMerchantStatusSchema),
  merchantController.updateMerchantStatus
);
router.delete('/:id', validate(merchantIdParamSchema), merchantController.deleteMerchant);

export default router;
