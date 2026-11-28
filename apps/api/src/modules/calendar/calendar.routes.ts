import { Router } from 'express';
import { requireAuth } from '../../middleware/auth';
import * as controller from './calendar.controller';

const router = Router();
router.use(requireAuth);

router.get('/', controller.getCalendar);

export default router;
