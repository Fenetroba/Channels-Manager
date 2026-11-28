import { Router } from 'express';
import { authLimiter } from '../../middleware/rateLimit';
import { validate } from '../../middleware/validate';
import { requireAuth } from '../../middleware/auth';
import {
  LoginSchema,
  RegisterSchema,
  UpdateProfileSchema,
  ChangePasswordSchema,
} from '@channel-manager/shared';
import * as controller from './auth.controller';

const router = Router();

router.post('/register', authLimiter, validate(RegisterSchema), controller.register);
router.post('/login', authLimiter, validate(LoginSchema), controller.login);
router.post('/refresh', authLimiter, controller.refresh);
router.post('/logout', controller.logout);
router.get('/me', requireAuth, controller.me);
router.patch('/profile', requireAuth, validate(UpdateProfileSchema), controller.updateProfile);
router.patch('/password', requireAuth, validate(ChangePasswordSchema), controller.changePassword);

export default router;
