import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema(
  {
    action: { type: String, required: true, trim: true },
    entityType: {
      type: String,
      enum: ['project', 'education', 'certification', 'experience', 'media', 'message', 'settings', 'auth', 'github'],
      required: true,
    },
    entityId: { type: String, default: '' },
    summary: { type: String, required: true, trim: true, maxlength: 400 },
    adminEmail: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now, index: true },
  },
  {
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const Activity = mongoose.model('Activity', activitySchema);

