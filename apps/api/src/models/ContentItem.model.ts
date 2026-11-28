import mongoose, { type Document, type Model } from 'mongoose';

export interface IContentItem extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  channelId: mongoose.Types.ObjectId;
  title: string;
  stage: string; // ContentStage enum value
  scheduledAt?: Date;
  caption?: string;
  hashtags: string[];
  assets: { type: string; url: string }[];
  checklist: string[];
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const assetSchema = new mongoose.Schema(
  { type: { type: String, required: true }, url: { type: String, required: true } },
  { _id: false },
);

const contentItemSchema = new mongoose.Schema<IContentItem>(
  {
    userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User',    required: true },
    channelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Channel', required: true },
    title: { type: String, required: true, trim: true, maxlength: 300 },
    stage: { type: String, default: 'idea' },
    scheduledAt: { type: Date },
    caption: { type: String, maxlength: 5000 },
    hashtags: [{ type: String }],
    assets: [assetSchema],
    checklist: [{ type: String }],
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

contentItemSchema.index({ userId: 1, stage: 1 });
contentItemSchema.index({ userId: 1, scheduledAt: 1, stage: 1 });
contentItemSchema.index({ channelId: 1 });

export const ContentItem: Model<IContentItem> =
  mongoose.models['ContentItem'] ??
  mongoose.model<IContentItem>('ContentItem', contentItemSchema);
