import mongoose, { type Document, type Model } from 'mongoose';

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  timezone: string;
  telegramChatId?: string;
  notificationPrefs: {
    email: boolean;
    telegram: boolean;
    push: boolean;
    inApp: boolean;
    digestTime: string; // HH:MM
  };
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new mongoose.Schema<IUser>(
  {
    name:         { type: String, required: true, trim: true, maxlength: 100 },
    // unique: true already creates the { email: 1 } index — no schema.index() needed
    email:        { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    timezone:     { type: String, default: 'UTC' },
    telegramChatId: { type: String },
    notificationPrefs: {
      email:       { type: Boolean, default: true  },
      telegram:    { type: Boolean, default: false },
      push:        { type: Boolean, default: false },
      inApp:       { type: Boolean, default: true  },
      digestTime:  { type: String,  default: '08:00' },
    },
  },
  { timestamps: true },
);

export const User: Model<IUser> =
  mongoose.models['User'] ?? mongoose.model<IUser>('User', userSchema);
