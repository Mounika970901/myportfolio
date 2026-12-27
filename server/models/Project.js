import mongoose from 'mongoose';

const mediaRefSchema = new mongoose.Schema(
  {
    mediaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Media', default: null },
    url: { type: String, default: '' },
    publicId: { type: String, default: '' },
    alt: { type: String, default: '' },
    originalName: { type: String, default: '' },
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    summary: { type: String, default: '', trim: true, maxlength: 400 },
    description: { type: String, required: true, trim: true, maxlength: 10000 },
    technologies: { type: [String], default: [] },
    features: { type: [String], default: [] },
    role: { type: String, default: '', trim: true, maxlength: 120 },
    contribution: { type: String, default: '', trim: true, maxlength: 3000 },
    year: { type: String, default: '', trim: true, maxlength: 20 },
    category: { type: String, default: '', trim: true, maxlength: 80 },
    thumbnail: { type: mediaRefSchema, default: () => ({}) },
    images: { type: [mediaRefSchema], default: [] },
    githubLink: { type: String, default: '', trim: true },
    githubRepositoryId: { type: Number, default: null },
    githubOwner: { type: String, default: '', trim: true },
    githubRepositoryName: { type: String, default: '', trim: true },
    githubTopics: { type: [String], default: [] },
    githubPrimaryLanguage: { type: String, default: '', trim: true },
    githubStars: { type: Number, default: 0 },
    githubForks: { type: Number, default: 0 },
    githubLicense: { type: String, default: '', trim: true },
    githubDefaultBranch: { type: String, default: 'main', trim: true },
    githubIsPrivate: { type: Boolean, default: false },
    githubCreatedAt: { type: Date, default: null },
    githubUpdatedAt: { type: Date, default: null },
    githubSyncedAt: { type: Date, default: null },
    readmeContent: { type: String, default: '' },
    readmeSections: {
      overview: { type: String, default: '' },
      problemStatement: { type: String, default: '' },
      objectives: { type: String, default: '' },
      installation: { type: String, default: '' },
      usage: { type: String, default: '' },
      dependencies: { type: String, default: '' },
      architecture: { type: String, default: '' },
    },
    liveDemoLink: { type: String, default: '', trim: true },
    manuallyEditedFields: { type: [String], default: [] },
    displayOrder: { type: Number, default: 0, index: true },
    isFeatured: { type: Boolean, default: false },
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

projectSchema.index(
  { githubRepositoryId: 1 },
  { unique: true, partialFilterExpression: { githubRepositoryId: { $type: 'number' } } }
);
projectSchema.index({ isPublished: 1, displayOrder: 1, createdAt: -1 });
projectSchema.index({ githubOwner: 1, githubRepositoryName: 1 });

export const Project = mongoose.model('Project', projectSchema);

