import { Router } from 'express';
import * as customerController from '../controllers/customer.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  customerIdParamSchema,
  customerOrdersSchema,
  listCustomersSchema,
  updateCustomerSchema,
} from '../validators/customer.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validate(listCustomersSchema), customerController.listCustomers);
router.get('/export', validate(listCustomersSchema), customerController.exportCustomers);
router.get('/:id', validate(customerOrdersSchema), customerController.getCustomerById);
router.get('/:id/orders', validate(customerOrdersSchema), customerController.getCustomerOrders);
router.patch('/:id', validate(updateCustomerSchema), customerController.updateCustomer);
router.put('/:id', validate(updateCustomerSchema), customerController.updateCustomer);
router.delete('/:id', validate(customerIdParamSchema), customerController.deleteCustomer);

export default router;
