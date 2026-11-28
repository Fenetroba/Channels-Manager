import { Router } from 'express';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { CreateTaskSchema, UpdateTaskSchema, TaskFiltersSchema, ReorderTasksSchema } from '@channel-manager/shared';
import * as controller from './tasks.controller';

const router = Router();
router.use(requireAuth);

router.get('/', validate(TaskFiltersSchema, 'query'), controller.list);
router.post('/', validate(CreateTaskSchema), controller.create);
router.patch('/reorder', validate(ReorderTasksSchema), controller.reorder);
router.patch('/:id', validate(UpdateTaskSchema), controller.update);
router.delete('/:id', controller.remove);
router.post('/:id/complete', controller.complete);

export default router;
