import { Router } from 'express';
import { requireAuth } from '../../middleware/auth';
import * as controller from './analytics.controller';

const router = Router();
router.use(requireAuth);

router.get('/overview',              controller.overview);
router.get('/channels/:id',          controller.channelStats);
router.post('/channels/:id/sync',    controller.triggerSync);
router.get('/channels/:id/debug',    controller.debugAccount);

export default router;
