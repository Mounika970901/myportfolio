import { Project } from '../models/Project.js';
import { Education } from '../models/Education.js';
import { Certification } from '../models/Certification.js';
import { Experience } from '../models/Experience.js';
import { Contact } from '../models/Contact.js';
import { Media } from '../models/Media.js';
import { Activity } from '../models/Activity.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { isCloudinaryConfigured } from '../config/env.js';
import { isRedisReady } from '../config/redis.js';
import { env } from '../config/env.js';

export const getDashboardStats = asyncHandler(async (_req, res) => {
  const [
    totalProjects,
    publishedProjects,
    draftProjects,
    totalEducation,
    totalCertifications,
    totalExperience,
    totalMessages,
    unreadMessages,
    totalMedia,
    recentMessages,
    recentActivity,
  ] = await Promise.all([
    Project.countDocuments(),
    Project.countDocuments({ isPublished: true }),
    Project.countDocuments({ isPublished: false }),
    Education.countDocuments(),
    Certification.countDocuments(),
    Experience.countDocuments(),
    Contact.countDocuments(),
    Contact.countDocuments({ isRead: false }),
    Media.countDocuments(),
    Contact.find().sort({ createdAt: -1 }).limit(5),
    Activity.find().sort({ createdAt: -1 }).limit(10),
  ]);

  res.status(200).json({
    success: true,
    stats: {
      totalProjects,
      publishedProjects,
      draftProjects,
      totalEducation,
      totalCertifications,
      totalExperience,
      totalMessages,
      unreadMessages,
      totalMedia,
    },
    integrations: {
      cloudinary: isCloudinaryConfigured(),
      redis: isRedisReady(),
      githubToken: Boolean(env.githubToken),
    },
    recentMessages,
    recentActivity,
  });
});

