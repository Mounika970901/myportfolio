import mongoose from 'mongoose';

const mediaRefSchema = new mongoose.Schema(
  {
    mediaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Media', default: null },
    url: { type: String, default: '' },
    publicId: { type: String, default: '' },
    alt: { type: String, default: '' },
  },
  { _id: false }
);

const educationSchema = new mongoose.Schema(
  {
    qualification: { type: String, required: true, trim: true, maxlength: 200 },
    institution: { type: String, required: true, trim: true, maxlength: 240 },
    affiliation: { type: String, default: '', trim: true, maxlength: 200 },
    location: { type: String, default: '', trim: true, maxlength: 160 },
    year: { type: String, default: '', trim: true, maxlength: 60 },
    grade: { type: String, default: '', trim: true, maxlength: 80 },
    description: { type: String, default: '', trim: true, maxlength: 2000 },
    image: { type: mediaRefSchema, default: () => ({}) },
    logo: { type: mediaRefSchema, default: () => ({}) },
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

educationSchema.index({ isPublished: 1, displayOrder: 1 });

export const Education = mongoose.model('Education', educationSchema);

