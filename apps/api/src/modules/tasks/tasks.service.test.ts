import { describe, it, expect, vi } from 'vitest';

vi.mock('../../models/Task.model', () => ({
  Task: {
    find:             vi.fn(),
    findOne:          vi.fn(),
    findOneAndUpdate: vi.fn(),
    create:           vi.fn(),
    countDocuments:   vi.fn(),
  },
}));

vi.mock('../../config/queues', () => ({
  reminderQueue: { add: vi.fn().mockResolvedValue({}) },
}));

import { Task } from '../../models/Task.model';
import { listTasks, completeTask } from './tasks.service';

const USER_ID = 'user123';

function chainFull(items: unknown[]) {
  const q = {
    sort:  vi.fn(),
    skip:  vi.fn(),
    limit: vi.fn(),
    lean:  vi.fn().mockResolvedValue(items),
  };
  q.sort.mockReturnValue(q);
  q.skip.mockReturnValue(q);
  q.limit.mockReturnValue(q);
  return q;
}

// ── listTasks() ───────────────────────────────────────────────────────────────

describe('tasks.service — listTasks()', () => {
  it('returns paginated tasks', async () => {
    const fake = [{ _id: 't1', title: 'Test task' }];
    vi.mocked(Task.find).mockReturnValueOnce(chainFull(fake) as never);
    vi.mocked(Task.countDocuments).mockResolvedValueOnce(1 as never);

    const result = await listTasks(USER_ID, { page: 1, limit: 20 });

    expect(result.items).toEqual(fake);
    expect(result.meta.total).toBe(1);
  });

  it('filters by userId', async () => {
    vi.mocked(Task.find).mockReturnValueOnce(chainFull([]) as never);
    vi.mocked(Task.countDocuments).mockResolvedValueOnce(0 as never);

    await listTasks(USER_ID, { page: 1, limit: 20 });

    const calls = vi.mocked(Task.find).mock.calls;
    const query = (calls[calls.length - 1] as unknown[])[0] as Record<string, unknown>;
    expect(String(query['userId'])).toBeTruthy();
  });
});

// ── completeTask() ────────────────────────────────────────────────────────────

describe('tasks.service — completeTask()', () => {
  it('throws 404 when task not found', async () => {
    vi.mocked(Task.findOneAndUpdate).mockResolvedValueOnce(null as never);

    await expect(completeTask(USER_ID, 'missing'))
      .rejects.toMatchObject({ statusCode: 404 });
  });

  it('sets status to done and completedAt', async () => {
    const task = { _id: 't1', status: 'done', completedAt: new Date() };
    vi.mocked(Task.findOneAndUpdate).mockResolvedValueOnce(task as never);

    await completeTask(USER_ID, 't1');

    const calls     = vi.mocked(Task.findOneAndUpdate).mock.calls;
    const updateArg = (calls[calls.length - 1] as unknown[])[1] as Record<string, unknown>;
    expect((updateArg['$set'] as Record<string, unknown>)['status']).toBe('done');
    expect((updateArg['$set'] as Record<string, unknown>)['completedAt']).toBeDefined();
  });
});
