import { Router } from 'express';
import * as orderController from '../controllers/order.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  listOrdersSchema,
  orderIdParamSchema,
  updateOrderSchema,
} from '../validators/order.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validate(listOrdersSchema), orderController.listOrders);
router.get('/export', validate(listOrdersSchema), orderController.exportOrders);
router.get('/:id', validate(orderIdParamSchema), orderController.getOrderById);
router.patch('/:id', validate(updateOrderSchema), orderController.updateOrder);
router.put('/:id', validate(updateOrderSchema), orderController.updateOrder);
router.delete('/:id', validate(orderIdParamSchema), orderController.deleteOrder);

export default router;
