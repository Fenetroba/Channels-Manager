import type { Request, Response, NextFunction } from 'express';
import * as service from './calendar.service';

export async function getCalendar(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const from = req.query['from'] as string | undefined;
    const to = req.query['to'] as string | undefined;
    res.json({ success: true, data: await service.getCalendar(req.user!.userId, from, to) });
  } catch (err) { next(err); }
}
