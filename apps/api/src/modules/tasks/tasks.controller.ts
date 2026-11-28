import type { Request, Response, NextFunction } from 'express';
import type { TaskFiltersInput } from '@channel-manager/shared';
import * as service from './tasks.service';

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    res.json({ success: true, data: await service.listTasks(req.user!.userId, req.query as unknown as TaskFiltersInput) });
  } catch (err) { next(err); }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    res.status(201).json({ success: true, data: await service.createTask(req.user!.userId, req.body) });
  } catch (err) { next(err); }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    res.json({ success: true, data: await service.updateTask(req.user!.userId, req.params['id']!, req.body) });
  } catch (err) { next(err); }
}

export async function reorder(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await service.reorderTasks(req.user!.userId, req.body.orderedIds);
    res.json({ success: true, data: null });
  } catch (err) { next(err); }
}

export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await service.deleteTask(req.user!.userId, req.params['id']!);
    res.json({ success: true, data: null });
  } catch (err) { next(err); }
}

export async function complete(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    res.json({ success: true, data: await service.completeTask(req.user!.userId, req.params['id']!) });
  } catch (err) { next(err); }
}
