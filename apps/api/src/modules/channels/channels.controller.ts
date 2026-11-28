import type { Request, Response, NextFunction } from 'express';
import type { ChannelFiltersInput } from '@channel-manager/shared';
import * as service from './channels.service';

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await service.listChannels(req.user!.userId, req.query as unknown as ChannelFiltersInput);
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const channel = await service.createChannel(req.user!.userId, req.body);
    res.status(201).json({ success: true, data: channel });
  } catch (err) { next(err); }
}

export async function getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const channel = await service.getChannel(req.user!.userId, req.params['id']!);
    res.json({ success: true, data: channel });
  } catch (err) { next(err); }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const channel = await service.updateChannel(req.user!.userId, req.params['id']!, req.body);
    res.json({ success: true, data: channel });
  } catch (err) { next(err); }
}

export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await service.deleteChannel(req.user!.userId, req.params['id']!);
    res.json({ success: true, data: null });
  } catch (err) { next(err); }
}

export async function listGroups(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const groups = await service.listGroups(req.user!.userId);
    res.json({ success: true, data: groups });
  } catch (err) { next(err); }
}

export async function createGroup(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const group = await service.createGroup(req.user!.userId, req.body);
    res.status(201).json({ success: true, data: group });
  } catch (err) { next(err); }
}

export async function updateGroup(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const group = await service.updateGroup(req.user!.userId, req.params['id']!, req.body);
    res.json({ success: true, data: group });
  } catch (err) { next(err); }
}

export async function deleteGroup(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await service.deleteGroup(req.user!.userId, req.params['id']!);
    res.json({ success: true, data: null });
  } catch (err) { next(err); }
}
