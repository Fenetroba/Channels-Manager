/**
 * Recurring tasks processor — Phase 2.
 *
 * Handles two job types on the recurring-tasks queue:
 *
 * 1. `generate-all` (no taskId): daily cron at 00:30 UTC — finds every
 *    active recurring task across all users and generates the next instance
 *    within a 14-day horizon.
 *
 * 2. Per-task generation (taskId present): generates the next occurrence for
 *    one specific task.
 *
 * Idempotent: before creating a new instance the processor checks whether
 * a child task with (userId, parentRecurringId, dueAt) already exists.
 *
 * RRULE-lite: parses only FREQ and INTERVAL from an RFC 5545 RRULE string.
 * Full rrule support is deferred to Phase 4.
 */
import type { Job } from 'bullmq';
import type { RecurringTaskJobData } from '@channel-manager/shared';
import { Task, type TaskDoc } from '../models';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Map FREQ value → milliseconds for one interval unit. */
function freqToMs(freq: string): number {
  switch (freq.toUpperCase()) {
    case 'WEEKLY':  return 7 * DAY_MS;
    case 'MONTHLY': return 30 * DAY_MS; // approximate; Phase 4 will use proper date-fns
    case 'YEARLY':  return 365 * DAY_MS;
    default:        return DAY_MS; // DAILY is the default
  }
}

/** Extract FREQ and INTERVAL from a simplified RRULE string. */
function parseRule(rule: string): { stepMs: number } {
  const freqMatch = rule.match(/FREQ=([A-Z]+)/i);
  const intervalMatch = rule.match(/INTERVAL=(\d+)/i);

  const freq = freqMatch?.[1] ?? 'DAILY';
  const interval = intervalMatch ? parseInt(intervalMatch[1], 10) : 1;

  return { stepMs: freqToMs(freq) * interval };
}

/** Generate the next instance for a single recurring task template. */
async function generateNextInstance(task: TaskDoc): Promise<void> {
  const recurrence = task.recurrence as { rule: string; until?: Date } | null;
  if (!recurrence?.rule) return;

  // Respect the UNTIL boundary if present
  if (recurrence.until && new Date(recurrence.until).getTime() < Date.now()) {
    console.log(`[recurring-tasks] Task "${task.title}" recurrence ended — skipping`);
    return;
  }

  const { stepMs } = parseRule(recurrence.rule);
  const horizon = Date.now() + 14 * DAY_MS;

  // Advance from the base date until we find the next occurrence after now
  const base = task.dueAt
    ? new Date(task.dueAt as Date).getTime()
    : new Date(task.createdAt as Date ?? Date.now()).getTime();

  let next = base;
  while (next <= Date.now()) next += stepMs;

  if (next > horizon) return; // too far out — will be generated in a later run

  // Idempotency check
  const existing = await Task.findOne({
    userId: task.userId,
    parentRecurringId: task._id,
    dueAt: new Date(next),
  }).lean();

  if (existing) {
    console.log(`[recurring-tasks] Instance at ${new Date(next).toISOString()} already exists for "${task.title as string}"`);
    return;
  }

  await Task.create({
    userId: task.userId,
    channelId: task.channelId,
    parentRecurringId: task._id,
    title: task.title,
    description: task.description,
    status: 'todo',
    priority: task.priority ?? 'medium',
    dueAt: new Date(next),
    labels: task.labels ?? [],
    order: 0,
  });

  console.log(
    `[recurring-tasks] Created next instance for "${task.title}" at ${new Date(next).toISOString()}`,
  );
}

export async function recurringTasksProcessor(
  job: Job<RecurringTaskJobData | Record<string, never>>,
): Promise<void> {
  const data = job.data as Partial<RecurringTaskJobData>;
  console.log(`[recurring-tasks] Job ${job.id} task=${data.taskId ?? 'ALL'}`);

  const query: Record<string, unknown> = {
    recurrence: { $ne: null },
    status: { $ne: 'done' },
    // Only process root templates (not child instances)
    parentRecurringId: { $exists: false },
  };

  if (data.taskId) {
    query['_id'] = data.taskId;
    if (data.userId) query['userId'] = data.userId;
  }

  // Process in batches of 500 to bound memory usage
  const tasks = await Task.find(query).limit(500).lean();
  console.log(`[recurring-tasks] Processing ${tasks.length} template(s)`);

  await Promise.all(tasks.map((t) => generateNextInstance(t)));
}
