import mongoose from 'mongoose';

const experienceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    organization: { type: String, required: true, trim: true, maxlength: 240 },
    period: { type: String, default: '', trim: true, maxlength: 80 },
    type: {
      type: String,
      enum: ['leadership', 'volunteer', 'experience'],
      default: 'leadership',
    },
    description: { type: String, default: '', trim: true, maxlength: 2000 },
    responsibilities: { type: [String], default: [] },
    relatedItems: { type: [String], default: [] },
    displayOrder: { type: Number, default: 0, index: true },
    isPublished: { type: Boolean, default: true, index: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

experienceSchema.index({ isPublished: 1, displayOrder: 1 });

export const Experience = mongoose.model('Experience', experienceSchema);

