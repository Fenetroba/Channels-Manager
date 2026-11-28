import type { Request, Response, NextFunction } from 'express';
import type { NotificationFiltersInput } from '@channel-manager/shared';
import * as service from './notifications.service';

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { res.json({ success: true, data: await service.listNotifications(req.user!.userId, req.query as unknown as NotificationFiltersInput) }); }
  catch (err) { next(err); }
}
export async function markRead(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { res.json({ success: true, data: await service.markRead(req.user!.userId, req.params['id']!) }); }
  catch (err) { next(err); }
}
export async function markAllRead(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { await service.markAllRead(req.user!.userId); res.json({ success: true, data: null }); }
  catch (err) { next(err); }
}
export async function getPreferences(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { res.json({ success: true, data: await service.getPreferences(req.user!.userId) }); }
  catch (err) { next(err); }
}
export async function updatePreferences(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { res.json({ success: true, data: await service.updatePreferences(req.user!.userId, req.body) }); }
  catch (err) { next(err); }
}
export async function telegramLink(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { res.json({ success: true, data: await service.generateTelegramCode(req.user!.userId) }); }
  catch (err) { next(err); }
}
