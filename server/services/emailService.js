import { Resend } from 'resend';
import { env, isResendConfigured } from '../config/env.js';

let resendClient = null;

function getResendClient() {
  if (!isResendConfigured()) return null;
  if (!resendClient) {
    resendClient = new Resend(env.resendApiKey);
  }
  return resendClient;
}

function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Sends a contact-form notification email via Resend.
 * Never throws for unconfigured keys; returns { sent, id?, reason? }.
 */
export async function sendContactNotificationEmail({
  name,
  email,
  subject,
  message,
  toEmail,
  submittedAt = new Date(),
}) {
  const client = getResendClient();
  if (!client) {
    console.warn('[resend] RESEND_API_KEY not configured; skipping email notification.');
    return { sent: false, reason: 'not_configured' };
  }

  const recipient = (toEmail || env.contactToEmail || 'mounika120613@gmail.com').trim();
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeSubject = escapeHtml(subject);
  const safeMessage = escapeHtml(message).replaceAll('\n', '<br />');
  const timestamp = submittedAt.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const html = `
<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#f5f6f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#171a18;">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #dde1d5;">
      <tr>
        <td style="padding:20px 28px;background:#171a18;color:#f1f2eb;">
          <p style="margin:0;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#d7ff64;">Portfolio Contact Form</p>
          <h1 style="margin:8px 0 0;font-size:20px;font-weight:600;">New Inquiry Received</h1>
        </td>
      </tr>
      <tr>
        <td style="padding:24px 28px;">
          <table width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;border-collapse:collapse;">
            <tr>
              <td style="padding:8px 0;color:#666d63;width:96px;vertical-align:top;"><strong>From</strong></td>
              <td style="padding:8px 0;">${safeName} &lt;<a href="mailto:${safeEmail}" style="color:#171a18;">${safeEmail}</a>&gt;</td>
            </tr>
            <tr>
              <td style="padding:8px 0;color:#666d63;vertical-align:top;"><strong>Subject</strong></td>
              <td style="padding:8px 0;">${safeSubject}</td>
            </tr>
            <tr>
              <td style="padding:8px 0;color:#666d63;vertical-align:top;"><strong>Received</strong></td>
              <td style="padding:8px 0;">${escapeHtml(timestamp)}</td>
            </tr>
          </table>
          <hr style="border:none;border-top:1px solid #dde1d5;margin:18px 0;" />
          <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#666d63;">Message</p>
          <div style="font-size:15px;line-height:1.65;color:#20251f;">${safeMessage}</div>
        </td>
      </tr>
      <tr>
        <td style="padding:14px 28px;background:#f5f6f0;border-top:1px solid #dde1d5;font-size:12px;color:#666d63;">
          Reply directly to this email to respond to ${safeName}. Also saved in your Admin Messages inbox.
        </td>
      </tr>
    </table>
  </body>
</html>`.trim();

  const text = [
    'New Portfolio Contact Inquiry',
    '',
    `From: ${name} <${email}>`,
    `Subject: ${subject}`,
    `Received: ${timestamp}`,
    '',
    'Message:',
    message,
  ].join('\n');

  const { data, error } = await client.emails.send({
    from: env.resendFromEmail,
    to: recipient,
    replyTo: email,
    subject: `[Portfolio] ${subject}`,
    html,
    text,
  });

  if (error) {
    console.error('[resend] Email send failed:', error);
    return { sent: false, reason: error.message || 'send_failed' };
  }

  return { sent: true, id: data?.id || null };
}

