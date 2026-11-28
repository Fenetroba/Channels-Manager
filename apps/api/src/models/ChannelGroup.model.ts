import mongoose, { type Document, type Model } from 'mongoose';

export interface IChannelGroup extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  name: string;
  color: string;
  createdAt: Date;
  updatedAt: Date;
}

const channelGroupSchema = new mongoose.Schema<IChannelGroup>(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    color: { type: String, default: '#6366f1' },
  },
  { timestamps: true },
);

export const ChannelGroup: Model<IChannelGroup> =
  mongoose.models['ChannelGroup'] ??
  mongoose.model<IChannelGroup>('ChannelGroup', channelGroupSchema);
