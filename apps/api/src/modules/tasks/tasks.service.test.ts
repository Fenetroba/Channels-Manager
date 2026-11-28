import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../models/Task.model', () => ({
  Task: {
    find:            vi.fn(),
    findOne:         vi.fn(),
    findOneAndUpdate: vi.fn(),
    create:          vi.fn(),
    countDocuments:  vi.fn(),
  },
}));

vi.mock('../../config/queues', () => ({
  reminderQueue: { add: vi.fn().mockResolvedValue({}) },
}));

import { Task } from '../../models/Task.model';
import { listTasks, completeTask } from './tasks.service';

const USER_ID = 'user123';

function chainFull(items: unknown[]) {
  const q = { sort: vi.fn(), skip: vi.fn(), limit: vi.fn(), lean: vi.fn().mockResolvedValue(items) };
  q.sort.mockReturnValue(q);
  q.skip.mockReturnValue(q);
  q.limit.mockReturnValue(q);
  return q;
}

describe('tasks.service — listTasks()', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns paginated tasks', async () => {
    const fake = [{ _id: 't1', title: 'Test task' }];
    vi.mocked(Task.find).mockReturnValue(chainFull(fake) as never);
    vi.mocked(Task.countDocuments).mockResolvedValue(1 as never);

    const result = await listTasks(USER_ID, { page: 1, limit: 20 });

    expect(result.items).toEqual(fake);
    expect(result.meta.total).toBe(1);
  });

  it('filters by userId', async () => {
    vi.mocked(Task.find).mockReturnValue(chainFull([]) as never);
    vi.mocked(Task.countDocuments).mockResolvedValue(0 as never);

    await listTasks(USER_ID, { page: 1, limit: 20 });

    const query = vi.mocked(Task.find).mock.calls[0]![0] as Record<string, unknown>;
    expect(String(query['userId'])).toBeTruthy();
  });
});

describe('tasks.service — completeTask()', () => {
  beforeEach(() => vi.clearAllMocks());

  it('throws 404 when task not found', async () => {
    vi.mocked(Task.findOneAndUpdate).mockResolvedValue(null as never);

    await expect(completeTask(USER_ID, 'missing'))
      .rejects.toMatchObject({ statusCode: 404 });
  });

  it('sets status to done and completedAt', async () => {
    const task = { _id: 't1', status: 'done', completedAt: new Date() };
    vi.mocked(Task.findOneAndUpdate).mockResolvedValue(task as never);

    const result = await completeTask(USER_ID, 't1');

    const updateArg = vi.mocked(Task.findOneAndUpdate).mock.calls[0]![1] as Record<string, unknown>;
    expect((updateArg['$set'] as Record<string, unknown>)['status']).toBe('done');
    expect((updateArg['$set'] as Record<string, unknown>)['completedAt']).toBeDefined();
  });
});
