import { Router } from 'express';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import {
  ContentFiltersSchema,
  CreateContentSchema,
  UpdateContentSchema,
  UpdateContentStageSchema,
  ScheduleContentSchema,
} from '@channel-manager/shared';
import * as controller from './content.controller';

const router = Router();
router.use(requireAuth);

router.get('/', validate(ContentFiltersSchema, 'query'), controller.list);
router.post('/', validate(CreateContentSchema), controller.create);
router.patch('/:id', validate(UpdateContentSchema), controller.update);
router.patch('/:id/stage', validate(UpdateContentStageSchema), controller.updateStage);
router.patch('/:id/schedule', validate(ScheduleContentSchema), controller.schedule);
router.delete('/:id', controller.remove);

export default router;
