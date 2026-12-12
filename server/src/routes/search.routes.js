import { Router } from 'express';
import { searchAll } from '../controllers/search.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { globalSearchSchema } from '../validators/search.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validate(globalSearchSchema), searchAll);

export default router;
