/**
 * Worker-local Mongoose model definitions.
 *
 * The worker is a separate process from the API, so it defines its own thin
 * model files. Schemas are intentionally loose (strict: false) to avoid
 * breaking changes if the API adds fields; only the fields the worker
 * actually reads/writes are listed explicitly.
 *
 * Each schema is typed with an explicit interface so `.lean()` results are
 * properly inferred across the processors.
 *
 * Mongoose caches models by name on the shared default connection, so the
 * `mongoose.models['X'] ?? mongoose.model(...)` guard makes these safe to
 * import multiple times.
 */
import mongoose, { type InferSchemaType, type Model } from 'mongoose';

// ---------------------------------------------------------------------------
// Task
// ---------------------------------------------------------------------------
const taskSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    channelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Channel' },
    parentRecurringId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task' },
    title: { type: String, required: true },
    description: { type: String },
    status: { type: String, default: 'todo' },
    priority: { type: String, default: 'medium' },
    dueAt: { type: Date },
    remindAt: [{ type: Date }],
    recurrence: {
      type: new mongoose.Schema(
        { rule: { type: String }, until: { type: Date } },
        { _id: false },
      ),
      default: null,
    },
    labels: [{ type: String }],
    order: { type: Number, default: 0 },
    completedAt: { type: Date },
  },
  { timestamps: true, strict: false },
);
taskSchema.index({ userId: 1, status: 1 });
taskSchema.index({ userId: 1, dueAt: 1, status: 1 });
taskSchema.index({ userId: 1, parentRecurringId: 1 });

export type TaskDoc = InferSchemaType<typeof taskSchema> & { _id: mongoose.Types.ObjectId };
export const Task: Model<TaskDoc> =
  (mongoose.models['Task'] as Model<TaskDoc>) ?? mongoose.model<TaskDoc>('Task', taskSchema);

// ---------------------------------------------------------------------------
// Channel
// ---------------------------------------------------------------------------
const channelSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'ChannelGroup' },
    platform: { type: String },
    name: { type: String, required: true },
    handle: { type: String },
    status: { type: String, default: 'active' },
    postingGoal: { perWeek: { type: Number, default: 0 } },
    lastPostedAt: { type: Date },
  },
  { timestamps: true, strict: false },
);
channelSchema.index({ userId: 1, status: 1 });

export type ChannelDoc = InferSchemaType<typeof channelSchema> & { _id: mongoose.Types.ObjectId };
export const Channel: Model<ChannelDoc> =
  (mongoose.models['Channel'] as Model<ChannelDoc>) ??
  mongoose.model<ChannelDoc>('Channel', channelSchema);

// ---------------------------------------------------------------------------
// ContentItem
// ---------------------------------------------------------------------------
const contentItemSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    channelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Channel', required: true },
    title: { type: String, required: true },
    stage: { type: String, default: 'idea' },
    scheduledAt: { type: Date },
  },
  { timestamps: true, strict: false },
);
contentItemSchema.index({ userId: 1, scheduledAt: 1, stage: 1 });

export type ContentItemDoc = InferSchemaType<typeof contentItemSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const ContentItem: Model<ContentItemDoc> =
  (mongoose.models['ContentItem'] as Model<ContentItemDoc>) ??
  mongoose.model<ContentItemDoc>('ContentItem', contentItemSchema);

// ---------------------------------------------------------------------------
// User
// ---------------------------------------------------------------------------
const userSchema = new mongoose.Schema(
  {
    name: { type: String },
    email: { type: String, required: true },
    timezone: { type: String, default: 'UTC' },
    telegramChatId: { type: String },
    notificationPrefs: {
      type: new mongoose.Schema(
        {
          email: { type: Boolean, default: true },
          telegram: { type: Boolean, default: false },
          push: { type: Boolean, default: false },
          inApp: { type: Boolean, default: true },
          digestTime: { type: String, default: '08:00' },
        },
        { _id: false },
      ),
      default: null,
    },
  },
  { timestamps: true, strict: false },
);

export type UserDoc = InferSchemaType<typeof userSchema> & { _id: mongoose.Types.ObjectId };
export const User: Model<UserDoc> =
  (mongoose.models['User'] as Model<UserDoc>) ?? mongoose.model<UserDoc>('User', userSchema);

// ---------------------------------------------------------------------------
// Notification
// ---------------------------------------------------------------------------
const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, required: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    link: { type: String },
    read: { type: Boolean, default: false },
    // Optional soft-reference fields for idempotency checks
    refType: { type: String },
    refId: { type: String },
  },
  { timestamps: true, strict: false },
);
notificationSchema.index({ userId: 1, read: 1 });
notificationSchema.index({ userId: 1, refType: 1, refId: 1 });

export type NotificationDoc = InferSchemaType<typeof notificationSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const Notification: Model<NotificationDoc> =
  (mongoose.models['Notification'] as Model<NotificationDoc>) ??
  mongoose.model<NotificationDoc>('Notification', notificationSchema);
