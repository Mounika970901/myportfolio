import { Activity } from '../models/Activity.js';

export async function logActivity({ action, entityType, entityId = '', summary, adminEmail = '' }) {
  try {
    await Activity.create({
      action,
      entityType,
      entityId: entityId ? String(entityId) : '',
      summary: String(summary || action).slice(0, 400),
      adminEmail,
    });
  } catch (err) {
    // Non-blocking audit log error
    console.warn('[activity] Failed to record activity:', err.message);
  }
}

