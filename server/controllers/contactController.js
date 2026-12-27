import { Contact } from '../models/Contact.js';
import { Settings } from '../models/Settings.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { cleanString } from '../utils/sanitize.js';
import { logActivity } from '../services/activityService.js';
import { sendContactNotificationEmail } from '../services/emailService.js';
import { env } from '../config/env.js';

export const submitContact = asyncHandler(async (req, res) => {
  const { name, email, subject, message } = req.body;
  const cleaned = {
    name: cleanString(name, 120),
    email: cleanString(email, 200).toLowerCase(),
    subject: cleanString(subject, 200),
    message: cleanString(message, 5000),
    ipAddress: req.ip || '',
  };

  const entry = await Contact.create(cleaned);

  // Use Resend contact inbox override (onboarding@resend.dev can only deliver to the account owner email)
  let recipient = env.contactToEmail;
  if (!recipient) {
    const settings = await Settings.findOne({ key: 'site' }).select('email').lean();
    recipient = settings?.email || '';
  }

  let emailSent = false;
  try {
    const result = await sendContactNotificationEmail({
      name: cleaned.name,
      email: cleaned.email,
      subject: cleaned.subject,
      message: cleaned.message,
      toEmail: recipient,
      submittedAt: entry.createdAt,
    });
    emailSent = Boolean(result.sent);
  } catch (err) {
    console.error('[contact] Resend notification error:', err.message);
  }

  res.status(201).json({
    success: true,
    message: emailSent
      ? 'Thank you for reaching out. Your message has been sent and saved.'
      : 'Thank you for reaching out. Your message has been received.',
    id: entry._id,
    emailSent,
  });
});

export const getMessages = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.unread === 'true') filter.isRead = false;

  const [items, total, unreadCount] = await Promise.all([
    Contact.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Contact.countDocuments(filter),
    Contact.countDocuments({ isRead: false }),
  ]);

  res.status(200).json({
    success: true,
    items,
    unreadCount,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

export const getMessageById = asyncHandler(async (req, res) => {
  const item = await Contact.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Message not found.');
  res.status(200).json({ success: true, item });
});

export const updateMessageStatus = asyncHandler(async (req, res) => {
  const item = await Contact.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Message not found.');
  if (typeof req.body.isRead === 'boolean') {
    item.isRead = req.body.isRead;
  }
  await item.save();
  res.status(200).json({ success: true, item });
});

export const deleteMessage = asyncHandler(async (req, res) => {
  const item = await Contact.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Message not found.');
  await Contact.deleteOne({ _id: item._id });
  await logActivity({
    action: 'delete',
    entityType: 'message',
    entityId: item._id,
    summary: `Deleted contact message from ${item.name}`,
    adminEmail: req.admin.email,
  });
  res.status(200).json({ success: true, message: 'Message deleted.' });
});

