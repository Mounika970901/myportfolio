import mongoose from 'mongoose';

export const MEDIA_CATEGORIES = [
  'project_thumbnail',
  'project_screenshot',
  'education',
  'institution_logo',
  'certification',
  'profile',
  'resume',
  'other',
];

const associatedRefSchema = new mongoose.Schema(
  {
    model: {
      type: String,
      enum: ['Project', 'Education', 'Certification', 'Settings'],
      required: true,
    },
    docId: { type: mongoose.Schema.Types.ObjectId, required: true },
    field: { type: String, default: '' },
  },
  { _id: false }
);

const mediaSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true, trim: true, maxlength: 255 },
    imageUrl: { type: String, required: true, trim: true },
    publicId: { type: String, required: true, unique: true, trim: true },
    storage: { type: String, enum: ['mongodb', 'cloudinary'], default: 'mongodb' },
    gridFsId: { type: mongoose.Schema.Types.ObjectId, default: null },
    resourceType: { type: String, enum: ['image', 'raw'], default: 'image' },
    format: { type: String, default: '' },
    mimeType: { type: String, default: '' },
    bytes: { type: Number, default: 0 },
    width: { type: Number, default: null },
    height: { type: Number, default: null },
    sha256: { type: String, default: null },
    category: {
      type: String,
      enum: MEDIA_CATEGORIES,
      default: 'other',
      index: true,
    },
    altText: { type: String, default: '', trim: true, maxlength: 300 },
    associatedContentId: { type: mongoose.Schema.Types.ObjectId, default: null, index: true },
    associatedRefs: { type: [associatedRefSchema], default: [] },
    sourceUrl: { type: String, default: '' },
    uploadedAt: { type: Date, default: Date.now, index: true },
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

mediaSchema.index(
  { sha256: 1 },
  { unique: true, partialFilterExpression: { sha256: { $type: 'string' } } }
);

export const Media = mongoose.model('Media', mediaSchema);

