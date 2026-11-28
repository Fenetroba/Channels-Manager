import { Router } from 'express';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { NotificationPrefsSchema, NotificationFiltersSchema } from '@channel-manager/shared';
import * as controller from './notifications.controller';

const router = Router();
router.use(requireAuth);

router.get('/', validate(NotificationFiltersSchema, 'query'), controller.list);
router.patch('/:id/read', controller.markRead);
router.post('/read-all', controller.markAllRead);
router.get('/preferences', controller.getPreferences);
router.patch('/preferences', validate(NotificationPrefsSchema), controller.updatePreferences);
router.post('/telegram/link', controller.telegramLink);

export default router;
