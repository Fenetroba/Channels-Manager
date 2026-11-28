import mongoose, { type Document, type Model } from 'mongoose';

export interface IPlatformAccount extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  channelId: mongoose.Types.ObjectId;
  platform: string;
  platformUserId: string;
  platformName?: string;    // YouTube channel display name
  thumbnailUrl?: string;    // YouTube channel avatar URL
  encryptedTokens: string;
  syncStatus: string;
  lastSyncAt?: Date;
  lastSyncError?: string;
  createdAt: Date;
  updatedAt: Date;
}

const platformAccountSchema = new mongoose.Schema<IPlatformAccount>(
  {
    userId:          { type: mongoose.Schema.Types.ObjectId, ref: 'User',    required: true },
    channelId:       { type: mongoose.Schema.Types.ObjectId, ref: 'Channel', required: true },
    platform:        { type: String, required: true },
    platformUserId:  { type: String, required: true },
    platformName:    { type: String },
    thumbnailUrl:    { type: String },
    encryptedTokens: { type: String, required: true },
    syncStatus:      { type: String, default: 'idle' },
    lastSyncAt:      { type: Date },
    lastSyncError:   { type: String },
  },
  { timestamps: true },
);

platformAccountSchema.index({ userId: 1, platform: 1 });
platformAccountSchema.index({ channelId: 1 }, { unique: true });

export const PlatformAccount: Model<IPlatformAccount> =
  mongoose.models['PlatformAccount'] ??
  mongoose.model<IPlatformAccount>('PlatformAccount', platformAccountSchema);
