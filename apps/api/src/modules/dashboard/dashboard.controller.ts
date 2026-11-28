import type { Request, Response, NextFunction } from 'express';
import * as service from './dashboard.service';

export async function summary(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { res.json({ success: true, data: await service.getSummary(req.user!.userId) }); }
  catch (err) { next(err); }
}
