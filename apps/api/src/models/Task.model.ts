import mongoose, { type Document, type Model } from 'mongoose';

export interface ITask extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  channelId?: mongoose.Types.ObjectId;
  /** Set on recurring child instances; points to the root template task. */
  parentRecurringId?: mongoose.Types.ObjectId;
  title: string;
  description?: string;
  status: string; // 'todo' | 'doing' | 'done'
  priority: string; // 'low' | 'medium' | 'high' | 'urgent'
  dueAt?: Date;
  remindAt: Date[];
  recurrence: { rule: string; until?: Date } | null;
  labels: string[];
  order: number;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const taskSchema = new mongoose.Schema<ITask>(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    channelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Channel' },
    parentRecurringId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task' },
    title: { type: String, required: true, trim: true, maxlength: 300 },
    description: { type: String, maxlength: 5000 },
    status: { type: String, default: 'todo' },
    priority: { type: String, default: 'medium' },
    dueAt: { type: Date },
    remindAt: [{ type: Date }],
    recurrence: {
      type: new mongoose.Schema(
        { rule: { type: String, required: true }, until: { type: Date } },
        { _id: false },
      ),
      default: null,
    },
    labels: [{ type: String }],
    order: { type: Number, default: 0 },
    completedAt: { type: Date },
  },
  { timestamps: true },
);

taskSchema.index({ userId: 1, status: 1 });
taskSchema.index({ userId: 1, dueAt: 1, status: 1 });
taskSchema.index({ userId: 1, parentRecurringId: 1 });

export const Task: Model<ITask> =
  mongoose.models['Task'] ?? mongoose.model<ITask>('Task', taskSchema);
