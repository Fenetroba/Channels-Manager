import { Channel } from '../../models/Channel.model';
import { Task } from '../../models/Task.model';

export async function getSummary(userId: string) {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfDay = new Date(startOfDay.getTime() + 86400000 - 1);
  const endOfWeek = new Date(startOfDay.getTime() + 7 * 86400000);

  const [
    tasksDueToday,
    tasksOverdue,
    tasksDueThisWeek,
    totalChannels,
    activeChannels,
    tasksByStatus,
  ] = await Promise.all([
    Task.countDocuments({
      userId,
      dueAt: { $gte: startOfDay, $lte: endOfDay },
      status: { $ne: 'done' },
    }),
    Task.countDocuments({
      userId,
      dueAt: { $lt: startOfDay },
      status: { $ne: 'done' },
    }),
    Task.countDocuments({
      userId,
      dueAt: { $gte: startOfDay, $lte: endOfWeek },
      status: { $ne: 'done' },
    }),
    Channel.countDocuments({ userId }),
    Channel.countDocuments({ userId, status: 'active' }),
    Task.aggregate([
      { $match: { userId: userId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  const statusCounts = { todo: 0, doing: 0, done: 0 };
  for (const s of tasksByStatus) {
    if (s._id in statusCounts) statusCounts[s._id as keyof typeof statusCounts] = s.count;
  }

  return {
    tasks: {
      dueToday: tasksDueToday,
      overdue: tasksOverdue,
      dueThisWeek: tasksDueThisWeek,
      ...statusCounts,
    },
    channels: { total: totalChannels, active: activeChannels },
  };
}
