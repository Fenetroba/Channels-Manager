import type { Request, Response, NextFunction } from 'express';
import * as service from './analytics.service';

export async function overview(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    res.json({ success: true, data: await service.getOverview(req.user!.userId) });
  } catch (err) { next(err); }
}

export async function channelStats(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const range = req.query['range'] as string | undefined;
    res.json({
      success: true,
      data: await service.getChannelStats(req.user!.userId, req.params['id']!, range),
    });
  } catch (err) { next(err); }
}

export async function triggerSync(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await service.triggerSync(req.user!.userId, req.params['id']!);
    res.json({ success: true, data: { message: 'Sync queued' } });
  } catch (err) { next(err); }
}

export async function debugAccount(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    res.json({ success: true, data: await service.debugAccount(req.user!.userId, req.params['id']!) });
  } catch (err) { next(err); }
}
