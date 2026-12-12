import { Router } from 'express';
import * as settingsController from '../controllers/settings.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  changePasswordSchema,
  updateNotificationPrefsSchema,
  updateProfileSchema,
} from '../validators/settings.validator.js';

const router = Router();

router.use(requireAuth);

router.patch('/password', validate(changePasswordSchema), settingsController.changePassword);
router.patch('/profile', validate(updateProfileSchema), settingsController.updateProfile);
router.get('/notifications', settingsController.getNotifications);
router.put(
  '/notifications',
  validate(updateNotificationPrefsSchema),
  settingsController.updateNotifications
);

export default router;
