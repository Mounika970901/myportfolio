import mongoose from 'mongoose';

const fileRefSchema = new mongoose.Schema(
  {
    mediaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Media', default: null },
    url: { type: String, default: '' },
    publicId: { type: String, default: '' },
    originalName: { type: String, default: '' },
    alt: { type: String, default: '' },
  },
  { _id: false }
);

const skillGroupSchema = new mongoose.Schema(
  {
    category: { type: String, required: true, trim: true },
    items: { type: [String], default: [] },
  },
  { _id: false }
);

const languageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    proficiency: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const socialLinkSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const paletteSchema = new mongoose.Schema(
  {
    bg: { type: String, default: '#171A18', match: /^#[0-9A-Fa-f]{6}$/ },
    surface: { type: String, default: '#202520', match: /^#[0-9A-Fa-f]{6}$/ },
    textPrimary: { type: String, default: '#F1F2EB', match: /^#[0-9A-Fa-f]{6}$/ },
    textSecondary: { type: String, default: '#92998E', match: /^#[0-9A-Fa-f]{6}$/ },
    accent: { type: String, default: '#D7FF64', match: /^#[0-9A-Fa-f]{6}$/ },
    border: { type: String, default: '#343B34', match: /^#[0-9A-Fa-f]{6}$/ },
  },
  { _id: false }
);

export const DEFAULT_THEME_CONFIG = {
  preset: 'graphite-lime',
  defaultMode: 'system',
  headingFont: 'Space Grotesk',
  bodyFont: 'Manrope',
  monoFont: 'IBM Plex Mono',
  dark: {
    bg: '#171A18',
    surface: '#202520',
    textPrimary: '#F1F2EB',
    textSecondary: '#92998E',
    accent: '#D7FF64',
    border: '#343B34',
  },
  light: {
    bg: '#F5F6F0',
    surface: '#FFFFFF',
    textPrimary: '#20251F',
    textSecondary: '#737A70',
    accent: '#B4D94B',
    border: '#DDE1D5',
  },
};

export const DEFAULT_COPY = {
  editionLabel: 'PORTFOLIO / EDITION 2026',
  plateRoleLabel: 'Software Development',
  ctaWork: 'Explore My Work',
  ctaResume: 'Download Resume',
  ctaContact: 'Contact Me',
  aboutLabel: 'About',
  aboutHeading: 'Grounded in fundamentals, built for clarity.',
  skillsLabel: 'Capabilities',
  skillsHeading: 'Tools & Strengths',
  skillsDescription:
    'Core programming languages, web technologies, databases, and collaborative strengths. Drag the bands or scroll to accelerate.',
  projectsLabel: 'Selected Work',
  projectsHeading: 'Projects & Case Studies',
  experienceLabel: 'Timeline',
  experienceHeading: 'Experience & Leadership',
  experienceDescription:
    'Academic team leadership and campus event coordination experience.',
  educationLabel: 'Academic Record',
  educationHeading: 'Education',
  educationDescription:
    'Foundation in Information Technology, Mathematics, Physics, and Chemistry. Explore each credential along the arc.',
  certificationsLabel: 'Credentials',
  certificationsHeading: 'Certifications',
  languagesLabel: 'Languages',
  contactLabel: 'Contact',
  contactHeading: "LET'S BUILD\nSOMETHING\nMEANINGFUL.",
  contactDescription:
    'Open to software development roles, internships, and collaborative projects. Messages are saved directly to my inbox.',
  contactSubmitLabel: 'Send Message',
  footerTagline: 'Crafted dynamically with Graphite & Electric Lime.',
};

const copySchema = new mongoose.Schema(
  {
    editionLabel: { type: String, default: DEFAULT_COPY.editionLabel, trim: true },
    plateRoleLabel: { type: String, default: DEFAULT_COPY.plateRoleLabel, trim: true },
    ctaWork: { type: String, default: DEFAULT_COPY.ctaWork, trim: true },
    ctaResume: { type: String, default: DEFAULT_COPY.ctaResume, trim: true },
    ctaContact: { type: String, default: DEFAULT_COPY.ctaContact, trim: true },
    aboutLabel: { type: String, default: DEFAULT_COPY.aboutLabel, trim: true },
    aboutHeading: { type: String, default: DEFAULT_COPY.aboutHeading, trim: true },
    skillsLabel: { type: String, default: DEFAULT_COPY.skillsLabel, trim: true },
    skillsHeading: { type: String, default: DEFAULT_COPY.skillsHeading, trim: true },
    skillsDescription: { type: String, default: DEFAULT_COPY.skillsDescription, trim: true },
    projectsLabel: { type: String, default: DEFAULT_COPY.projectsLabel, trim: true },
    projectsHeading: { type: String, default: DEFAULT_COPY.projectsHeading, trim: true },
    experienceLabel: { type: String, default: DEFAULT_COPY.experienceLabel, trim: true },
    experienceHeading: { type: String, default: DEFAULT_COPY.experienceHeading, trim: true },
    experienceDescription: { type: String, default: DEFAULT_COPY.experienceDescription, trim: true },
    educationLabel: { type: String, default: DEFAULT_COPY.educationLabel, trim: true },
    educationHeading: { type: String, default: DEFAULT_COPY.educationHeading, trim: true },
    educationDescription: { type: String, default: DEFAULT_COPY.educationDescription, trim: true },
    certificationsLabel: { type: String, default: DEFAULT_COPY.certificationsLabel, trim: true },
    certificationsHeading: { type: String, default: DEFAULT_COPY.certificationsHeading, trim: true },
    languagesLabel: { type: String, default: DEFAULT_COPY.languagesLabel, trim: true },
    contactLabel: { type: String, default: DEFAULT_COPY.contactLabel, trim: true },
    contactHeading: { type: String, default: DEFAULT_COPY.contactHeading, trim: true },
    contactDescription: { type: String, default: DEFAULT_COPY.contactDescription, trim: true },
    contactSubmitLabel: { type: String, default: DEFAULT_COPY.contactSubmitLabel, trim: true },
    footerTagline: { type: String, default: DEFAULT_COPY.footerTagline, trim: true },
  },
  { _id: false }
);

const themeConfigSchema = new mongoose.Schema(
  {
    preset: { type: String, default: 'graphite-lime', trim: true },
    defaultMode: { type: String, enum: ['system', 'dark', 'light'], default: 'system' },
    headingFont: {
      type: String,
      enum: ['Space Grotesk', 'Playfair Display', 'Manrope', 'DM Sans'],
      default: 'Space Grotesk',
    },
    bodyFont: {
      type: String,
      enum: ['Manrope', 'Inter', 'DM Sans'],
      default: 'Manrope',
    },
    monoFont: {
      type: String,
      enum: ['IBM Plex Mono', 'DM Mono'],
      default: 'IBM Plex Mono',
    },
    dark: { type: paletteSchema, default: () => ({ ...DEFAULT_THEME_CONFIG.dark }) },
    light: { type: paletteSchema, default: () => ({ ...DEFAULT_THEME_CONFIG.light }) },
  },
  { _id: false }
);

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'site', unique: true, immutable: true },
    fullName: { type: String, default: 'Peethani Mounika', trim: true },
    headline: {
      type: String,
      default: 'Building thoughtful software with curiosity, creativity, and clarity.',
      trim: true,
    },
    subheadline: {
      type: String,
      default:
        'B.Tech Information Technology graduate interested in software development, web technologies, and continuous learning.',
      trim: true,
    },
    about: {
      type: String,
      default:
        'I am a motivated and detail-oriented B.Tech Information Technology graduate with an interest in software development, coding, and learning new technologies.\n\nI enjoy working on projects, collaborating with teams, solving problems, and continuously improving my technical skills. I have experience leading academic project teams and participating in college events.',
      trim: true,
    },
    availabilityLabel: { type: String, default: 'Open to Software Roles', trim: true },
    email: { type: String, default: 'mounika120613@gmail.com', trim: true },
    phone: { type: String, default: '9100999616', trim: true },
    location: { type: String, default: 'Hyderabad, Telangana, India', trim: true },
    githubUrl: { type: String, default: '', trim: true },
    linkedinUrl: { type: String, default: '', trim: true },
    socialLinks: { type: [socialLinkSchema], default: [] },
    resumeFile: { type: fileRefSchema, default: () => ({}) },
    profileImage: { type: fileRefSchema, default: () => ({}) },
    accentColor: {
      type: String,
      default: '#D7FF64',
      match: /^#[0-9A-Fa-f]{6}$/,
    },
    themeConfig: { type: themeConfigSchema, default: () => ({ ...DEFAULT_THEME_CONFIG }) },
    copy: { type: copySchema, default: () => ({ ...DEFAULT_COPY }) },
    skills: {
      type: [skillGroupSchema],
      default: [
        { category: 'Programming Language', items: ['Python'] },
        { category: 'Web Development', items: ['HTML', 'CSS', 'JavaScript'] },
        { category: 'Database', items: ['SQL'] },
        { category: 'Soft Skills', items: ['Communication', 'Leadership', 'Time Management', 'Teamwork'] },
      ],
    },
    languages: {
      type: [languageSchema],
      default: [
        { name: 'English', proficiency: 'Professional' },
        { name: 'Telugu', proficiency: 'Native' },
        { name: 'Hindi', proficiency: 'Working Proficiency' },
      ],
    },
    seoTitle: { type: String, default: 'Peethani Mounika — Creative Software Developer', trim: true },
    seoDescription: {
      type: String,
      default:
        'Personal portfolio of Peethani Mounika, B.Tech Information Technology graduate from Hyderabad, Telangana.',
      trim: true,
    },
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

export const Settings = mongoose.model('Settings', settingsSchema);
