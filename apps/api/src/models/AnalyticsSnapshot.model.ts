import mongoose, { type Document, type Model } from 'mongoose';

export interface IAnalyticsSnapshot extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  channelId: mongoose.Types.ObjectId;
  date: Date;
  followers: number;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  posts: number;
  raw?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const analyticsSnapshotSchema = new mongoose.Schema<IAnalyticsSnapshot>(
  {
    userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User',    required: true },
    channelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Channel', required: true },
    date:      { type: Date, required: true },
    followers: { type: Number, default: 0 },
    views:     { type: Number, default: 0 },
    likes:     { type: Number, default: 0 },
    comments:  { type: Number, default: 0 },
    shares:    { type: Number, default: 0 },
    posts:     { type: Number, default: 0 },
    raw:       { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true },
);

analyticsSnapshotSchema.index({ channelId: 1, date: 1 }, { unique: true });
analyticsSnapshotSchema.index({ userId: 1, channelId: 1, date: -1 });
// Supports the overview aggregation: match userId, sort channelId+date desc for $group $first
analyticsSnapshotSchema.index({ userId: 1, date: -1 });

export const AnalyticsSnapshot: Model<IAnalyticsSnapshot> =
  mongoose.models['AnalyticsSnapshot'] ??
  mongoose.model<IAnalyticsSnapshot>('AnalyticsSnapshot', analyticsSnapshotSchema);
