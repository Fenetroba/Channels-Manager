import mongoose, { type Document, type Model } from 'mongoose';

export interface IChannel extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  groupId?: mongoose.Types.ObjectId;
  platform: string;
  name: string;
  handle?: string;
  url?: string;
  contactEmail?: string;
  channelCreatedAt?: Date;
  niche?: string;
  purpose?: string;         // 'monetization' | 'advertising'
  monetizationType?: string;
  advertisingType?: string;
  tags: string[];
  status: string;
  postingGoal: { perWeek: number };
  notes?: string;
  noteDueAt?: Date;
  noteCompleted?: boolean;
  lastPostedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const channelSchema = new mongoose.Schema<IChannel>(
  {
    userId:  { type: mongoose.Schema.Types.ObjectId, ref: 'User',         required: true },
    groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'ChannelGroup' },
    platform: { type: String, required: true },
    name:     { type: String, required: true, trim: true, maxlength: 100 },
    handle:   { type: String, trim: true, maxlength: 100 },
    url:      { type: String },
    contactEmail: { type: String, trim: true, maxlength: 254 },
    channelCreatedAt: { type: Date },
    niche:    { type: String, maxlength: 100 },
    purpose:          { type: String },
    monetizationType: { type: String },
    advertisingType:  { type: String },
    tags:     [{ type: String }],
    status:   { type: String, default: 'active' },
    postingGoal: { perWeek: { type: Number, default: 0 } },
    notes:         { type: String, maxlength: 2000 },
    noteDueAt:     { type: Date },
    noteCompleted: { type: Boolean, default: false },
    lastPostedAt:  { type: Date },
  },
  { timestamps: true },
);

channelSchema.index({ userId: 1, status: 1 });
channelSchema.index({ userId: 1, platform: 1 });
channelSchema.index({ userId: 1, niche: 1 });
channelSchema.index({ userId: 1, purpose: 1 });
channelSchema.index({ userId: 1, noteDueAt: 1, noteCompleted: 1 });

export const Channel: Model<IChannel> =
  mongoose.models['Channel'] ?? mongoose.model<IChannel>('Channel', channelSchema);
