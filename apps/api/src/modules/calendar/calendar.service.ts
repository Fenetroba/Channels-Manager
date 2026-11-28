import { Task } from '../../models/Task.model';
import { ContentItem } from '../../models/ContentItem.model';

export interface CalendarEvent {
  id: string;
  type: 'task' | 'content';
  title: string;
  date: string; // ISO string
  status: string;
  channelId?: string;
  priority?: string;
  stage?: string;
}

export async function getCalendar(
  userId: string,
  from?: string,
  to?: string,
): Promise<CalendarEvent[]> {
  const start = from ? new Date(from) : new Date(new Date().setDate(1));
  const end = to ? new Date(to) : new Date(new Date(start).setMonth(start.getMonth() + 1));

  const [tasks, contentItems] = await Promise.all([
    Task.find({
      userId,
      dueAt: { $gte: start, $lte: end },
    }).lean(),
    ContentItem.find({
      userId,
      scheduledAt: { $gte: start, $lte: end },
    }).lean(),
  ]);

  const events: CalendarEvent[] = [
    ...tasks.map((t) => ({
      id: t._id.toString(),
      type: 'task' as const,
      title: t.title,
      date: t.dueAt!.toISOString(),
      status: t.status,
      channelId: t.channelId?.toString(),
      priority: t.priority,
    })),
    ...contentItems.map((c) => ({
      id: c._id.toString(),
      type: 'content' as const,
      title: c.title,
      date: c.scheduledAt!.toISOString(),
      status: c.stage,
      channelId: c.channelId.toString(),
      stage: c.stage,
    })),
  ];

  return events.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}
