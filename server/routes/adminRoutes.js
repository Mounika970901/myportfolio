import { Router } from 'express';
import { login, logout, getMe } from '../controllers/authController.js';
import {
  getAdminProjects,
  createProject,
  updateProject,
  deleteProject,
  reorderProjects,
} from '../controllers/projectController.js';
import {
  getAdminEducation,
  createEducation,
  updateEducation,
  deleteEducation,
  reorderEducation,
} from '../controllers/educationController.js';
import {
  getAdminCertifications,
  createCertification,
  updateCertification,
  deleteCertification,
  reorderCertifications,
} from '../controllers/certificationController.js';
import {
  getAdminExperience,
  createExperience,
  updateExperience,
  deleteExperience,
  reorderExperience,
} from '../controllers/experienceController.js';
import { uploadMedia, getMedia, deleteMedia } from '../controllers/mediaController.js';
import {
  previewGitHubRepo,
  importGitHubProject,
  syncGitHubProject,
} from '../controllers/githubController.js';
import {
  getMessages,
  getMessageById,
  updateMessageStatus,
  deleteMessage,
} from '../controllers/contactController.js';
import { getPublicSettings, updateSettings } from '../controllers/settingsController.js';
import { getDashboardStats } from '../controllers/dashboardController.js';
import { requireAdmin } from '../middleware/auth.js';
import { loginRateLimiter, githubImportRateLimiter } from '../middleware/rateLimit.js';
import { uploadMediaMulter } from '../middleware/upload.js';
import { handleValidation } from '../middleware/validate.js';
import {
  loginValidator,
  mongoIdParam,
  projectValidator,
  educationValidator,
  certificationValidator,
  experienceValidator,
  settingsValidator,
  githubUrlValidator,
  reorderValidator,
} from '../validators/validators.js';

const router = Router();

// Public auth endpoint (rate-limited + CSRF checked globally for state changes)
router.post('/login', loginRateLimiter, loginValidator, handleValidation, login);
router.post('/logout', logout);

// Every route below requires a valid authenticated admin session
router.use(requireAdmin);

router.get('/me', getMe);
router.get('/dashboard', getDashboardStats);

// Settings
router.get('/settings', getPublicSettings);
router.put('/settings', settingsValidator, handleValidation, updateSettings);

// Projects
router.get('/projects', getAdminProjects);
router.post('/projects', projectValidator, handleValidation, createProject);
router.put('/projects/reorder', reorderValidator, handleValidation, reorderProjects);
router.put('/projects/:id', mongoIdParam('id'), projectValidator, handleValidation, updateProject);
router.delete('/projects/:id', mongoIdParam('id'), handleValidation, deleteProject);

// Education
router.get('/education', getAdminEducation);
router.post('/education', educationValidator, handleValidation, createEducation);
router.put('/education/reorder', reorderValidator, handleValidation, reorderEducation);
router.put('/education/:id', mongoIdParam('id'), educationValidator, handleValidation, updateEducation);
router.delete('/education/:id', mongoIdParam('id'), handleValidation, deleteEducation);

// Certifications
router.get('/certifications', getAdminCertifications);
router.post('/certifications', certificationValidator, handleValidation, createCertification);
router.put('/certifications/reorder', reorderValidator, handleValidation, reorderCertifications);
router.put('/certifications/:id', mongoIdParam('id'), certificationValidator, handleValidation, updateCertification);
router.delete('/certifications/:id', mongoIdParam('id'), handleValidation, deleteCertification);

// Experience & Leadership
router.get('/experience', getAdminExperience);
router.post('/experience', experienceValidator, handleValidation, createExperience);
router.put('/experience/reorder', reorderValidator, handleValidation, reorderExperience);
router.put('/experience/:id', mongoIdParam('id'), experienceValidator, handleValidation, updateExperience);
router.delete('/experience/:id', mongoIdParam('id'), handleValidation, deleteExperience);

// Media library
router.get('/media', getMedia);
router.post('/media/upload', uploadMediaMulter.single('file'), uploadMedia);
router.delete('/media/:id', mongoIdParam('id'), handleValidation, deleteMedia);

// GitHub importer
router.get('/github/preview/:owner/:repo', githubImportRateLimiter, previewGitHubRepo);
router.post('/github/import', githubImportRateLimiter, githubUrlValidator, handleValidation, importGitHubProject);
router.post('/github/sync/:projectId', githubImportRateLimiter, mongoIdParam('projectId'), handleValidation, syncGitHubProject);

// Contact messages
router.get('/messages', getMessages);
router.get('/messages/:id', mongoIdParam('id'), handleValidation, getMessageById);
router.patch('/messages/:id', mongoIdParam('id'), handleValidation, updateMessageStatus);
router.delete('/messages/:id', mongoIdParam('id'), handleValidation, deleteMessage);

export default router;

