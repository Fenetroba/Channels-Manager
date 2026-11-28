import { Router } from 'express';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import {
  CreateChannelGroupSchema,
  CreateChannelSchema,
  UpdateChannelGroupSchema,
  UpdateChannelSchema,
  ChannelFiltersSchema,
} from '@channel-manager/shared';
import * as controller from './channels.controller';

const router = Router();
router.use(requireAuth);

// Channel groups
router.get('/channel-groups', controller.listGroups);
router.post('/channel-groups', validate(CreateChannelGroupSchema), controller.createGroup);
router.patch('/channel-groups/:id', validate(UpdateChannelGroupSchema), controller.updateGroup);
router.delete('/channel-groups/:id', controller.deleteGroup);

// Channels
router.get('/', validate(ChannelFiltersSchema, 'query'), controller.list);
router.post('/', validate(CreateChannelSchema), controller.create);
router.get('/:id', controller.getOne);
router.patch('/:id', validate(UpdateChannelSchema), controller.update);
router.delete('/:id', controller.remove);

export default router;
