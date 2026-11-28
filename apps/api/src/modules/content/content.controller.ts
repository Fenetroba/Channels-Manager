import type { Request, Response, NextFunction } from 'express';
import type { ContentFiltersInput } from '@channel-manager/shared';
import * as service from './content.service';

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    res.json({ success: true, data: await service.listContent(req.user!.userId, req.query as unknown as ContentFiltersInput) });
  } catch (err) { next(err); }
}
export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    res.status(201).json({ success: true, data: await service.createContent(req.user!.userId, req.body) });
  } catch (err) { next(err); }
}
export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    res.json({ success: true, data: await service.updateContent(req.user!.userId, req.params['id']!, req.body) });
  } catch (err) { next(err); }
}
export async function updateStage(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    res.json({ success: true, data: await service.updateContentStage(req.user!.userId, req.params['id']!, req.body.stage) });
  } catch (err) { next(err); }
}
export async function schedule(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    res.json({ success: true, data: await service.scheduleContent(req.user!.userId, req.params['id']!, req.body.scheduledAt) });
  } catch (err) { next(err); }
}
export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await service.deleteContent(req.user!.userId, req.params['id']!);
    res.json({ success: true, data: null });
  } catch (err) { next(err); }
}
