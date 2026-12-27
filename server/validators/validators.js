import { body, param } from 'express-validator';

export const mongoIdParam = (name = 'id') => [
  param(name).isMongoId().withMessage(`Invalid ${name} format.`),
];

export const loginValidator = [
  body('email').isEmail().normalizeEmail().withMessage('Please enter a valid email address.'),
  body('password').isString().isLength({ min: 1, max: 200 }).withMessage('Password is required.'),
];

export const contactValidator = [
  body('name').isString().trim().isLength({ min: 2, max: 120 }).withMessage('Name must be between 2 and 120 characters.'),
  body('email').isEmail().normalizeEmail().withMessage('Please enter a valid email address.'),
  body('subject').isString().trim().isLength({ min: 2, max: 200 }).withMessage('Subject must be between 2 and 200 characters.'),
  body('message').isString().trim().isLength({ min: 10, max: 5000 }).withMessage('Message must be between 10 and 5000 characters.'),
];

export const projectValidator = [
  body('title').isString().trim().isLength({ min: 2, max: 160 }).withMessage('Project title is required (2–160 chars).'),
  body('description').isString().trim().isLength({ min: 5, max: 10000 }).withMessage('Project description is required.'),
  body('summary').optional().isString().trim().isLength({ max: 400 }),
  body('role').optional().isString().trim().isLength({ max: 120 }),
  body('contribution').optional().isString().trim().isLength({ max: 3000 }),
  body('year').optional().isString().trim().isLength({ max: 20 }),
  body('category').optional().isString().trim().isLength({ max: 80 }),
  body('technologies').optional().isArray({ max: 40 }),
  body('features').optional().isArray({ max: 40 }),
  body('displayOrder').optional().isInt({ min: 0, max: 10000 }),
  body('isPublished').optional().isBoolean(),
  body('isFeatured').optional().isBoolean(),
];

export const educationValidator = [
  body('qualification').isString().trim().isLength({ min: 2, max: 200 }).withMessage('Qualification is required.'),
  body('institution').isString().trim().isLength({ min: 2, max: 240 }).withMessage('Institution name is required.'),
  body('affiliation').optional().isString().trim().isLength({ max: 200 }),
  body('location').optional().isString().trim().isLength({ max: 160 }),
  body('year').optional().isString().trim().isLength({ max: 60 }),
  body('grade').optional().isString().trim().isLength({ max: 80 }),
  body('description').optional().isString().trim().isLength({ max: 2000 }),
  body('displayOrder').optional().isInt({ min: 0, max: 10000 }),
  body('isPublished').optional().isBoolean(),
];

export const certificationValidator = [
  body('title').isString().trim().isLength({ min: 2, max: 200 }).withMessage('Certification title is required.'),
  body('issuingOrganization').isString().trim().isLength({ min: 2, max: 200 }).withMessage('Issuing organization is required.'),
  body('issueDate').optional().isString().trim().isLength({ max: 60 }),
  body('credentialId').optional().isString().trim().isLength({ max: 140 }),
  body('credentialUrl').optional().isString().trim().isLength({ max: 600 }),
  body('description').optional().isString().trim().isLength({ max: 2000 }),
  body('displayOrder').optional().isInt({ min: 0, max: 10000 }),
  body('isPublished').optional().isBoolean(),
];

export const experienceValidator = [
  body('title').isString().trim().isLength({ min: 2, max: 200 }).withMessage('Title is required.'),
  body('organization').isString().trim().isLength({ min: 2, max: 240 }).withMessage('Organization is required.'),
  body('period').optional().isString().trim().isLength({ max: 80 }),
  body('type').optional().isIn(['leadership', 'volunteer', 'experience']),
  body('description').optional().isString().trim().isLength({ max: 2000 }),
  body('responsibilities').optional().isArray({ max: 30 }),
  body('relatedItems').optional().isArray({ max: 20 }),
  body('displayOrder').optional().isInt({ min: 0, max: 10000 }),
  body('isPublished').optional().isBoolean(),
];

export const settingsValidator = [
  body('fullName').optional().isString().trim().isLength({ min: 2, max: 120 }),
  body('headline').optional().isString().trim().isLength({ min: 2, max: 240 }),
  body('subheadline').optional().isString().trim().isLength({ max: 400 }),
  body('about').optional().isString().trim().isLength({ max: 5000 }),
  body('email').optional().isEmail().normalizeEmail().withMessage('Valid email required.'),
  body('phone').optional().isString().trim().isLength({ max: 40 }),
  body('location').optional().isString().trim().isLength({ max: 160 }),
  body('accentColor')
    .optional()
    .matches(/^#[0-9A-Fa-f]{6}$/)
    .withMessage('Accent color must be a 6-digit hex code (e.g. #D7FF64).'),
  body('themeConfig').optional().isObject(),
  body('copy').optional().isObject(),
];

export const githubUrlValidator = [
  body('url').isString().trim().isLength({ min: 10, max: 400 }).withMessage('Please provide a valid GitHub repository URL.'),
];

export const reorderValidator = [
  body('items').isArray({ min: 1, max: 200 }).withMessage('Items array is required.'),
  body('items.*.id').isMongoId().withMessage('Invalid item ID.'),
  body('items.*.displayOrder').isInt({ min: 0, max: 10000 }).withMessage('Invalid display order.'),
];

