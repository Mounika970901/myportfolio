import { Router } from 'express';
import { getPublicProjects, getPublicProjectById } from '../controllers/projectController.js';
import { getPublicEducation } from '../controllers/educationController.js';
import { getPublicCertifications } from '../controllers/certificationController.js';
import { getPublicExperience } from '../controllers/experienceController.js';
import { getPublicSettings } from '../controllers/settingsController.js';
import { submitContact } from '../controllers/contactController.js';
import { serveMedia } from '../controllers/mediaController.js';
import { contactRateLimiter } from '../middleware/rateLimit.js';
import { contactValidator } from '../validators/validators.js';
import { handleValidation } from '../middleware/validate.js';
import { getDBStatus } from '../config/db.js';
import { isRedisReady } from '../config/redis.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    db: getDBStatus(),
    redis: isRedisReady() ? 'connected' : 'memory_fallback',
    timestamp: new Date().toISOString(),
  });
});

router.get('/csrf-token', (req, res) => {
  res.status(200).json({
    success: true,
    csrfToken: req.csrfTokenValue,
  });
});

router.get('/settings', getPublicSettings);
router.get('/projects', getPublicProjects);
router.get('/projects/:id', getPublicProjectById);
router.get('/education', getPublicEducation);
router.get('/certifications', getPublicCertifications);
router.get('/experience', getPublicExperience);
router.get('/media/:id', serveMedia);

router.post('/contact', contactRateLimiter, contactValidator, handleValidation, submitContact);

export default router;

