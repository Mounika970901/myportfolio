import mongoose from 'mongoose';

const certificateFileSchema = new mongoose.Schema(
  {
    mediaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Media', default: null },
    url: { type: String, default: '' },
    publicId: { type: String, default: '' },
    resourceType: { type: String, enum: ['image', 'raw', ''], default: '' },
    originalName: { type: String, default: '' },
    alt: { type: String, default: '' },
  },
  { _id: false }
);

const certificationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    issuingOrganization: { type: String, required: true, trim: true, maxlength: 200 },
    issueDate: { type: String, default: '', trim: true, maxlength: 60 },
    credentialId: { type: String, default: '', trim: true, maxlength: 140 },
    credentialUrl: { type: String, default: '', trim: true },
    description: { type: String, default: '', trim: true, maxlength: 2000 },
    certificateFile: { type: certificateFileSchema, default: () => ({}) },
    displayOrder: { type: Number, default: 0, index: true },
    isPublished: { type: Boolean, default: false, index: true },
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

certificationSchema.index({ isPublished: 1, displayOrder: 1 });

export const Certification = mongoose.model('Certification', certificationSchema);

