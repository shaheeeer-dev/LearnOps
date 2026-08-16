import nodemailer from 'nodemailer';
import { logger } from '../config/logger';

interface EmailOptions {
  to: string;
  subject: string;
  text: string;
  html: string;
}

// Singleton transporter setup
let transporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter | null {
  if (transporter) return transporter;

  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT) || 587;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (host && user && pass) {
    transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
    logger.info({ host, port }, '📧 Configured SMTP mail transporter');
    return transporter;
  }

  logger.info('📧 SMTP credentials not configured. Email service will run in log-only mode.');
  return null;
}

/**
 * Send an email using SMTP transporter if configured, or fall back to logging in dev/test environment.
 */
export async function sendEmail({ to, subject, text, html }: EmailOptions): Promise<boolean> {
  const from = process.env.EMAIL_FROM || '"LearnOps Security" <no-reply@learnops.dev>';
  const activeTransporter = getTransporter();

  if (activeTransporter) {
    try {
      const info = await activeTransporter.sendMail({
        from,
        to,
        subject,
        text,
        html,
      });
      logger.info({ messageId: info.messageId, to, subject }, '✉️ Email sent successfully');
      return true;
    } catch (err) {
      logger.error({ err, to, subject }, '❌ Failed to send email via SMTP');
      return false;
    }
  }

  // Development / fallback logging mode
  logger.info(
    {
      to,
      subject,
      text,
    },
    '✉️ [DEV MAIL LOG] Simulated email delivery'
  );
  return true;
}

/**
 * Send security notification email for password change
 */
export async function sendPasswordChangedEmail(toEmail: string, displayName?: string): Promise<boolean> {
  const name = displayName || 'Learner';
  const subject = '🔒 Security Alert: Your LearnOps Password Was Changed';
  const text = `Hello ${name},\n\nYour LearnOps account password was successfully updated. If you did not make this change, please contact support immediately.\n\n- The LearnOps Team`;
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e4e4e7; rounded: 16px;">
      <h2 style="color: #18181b; margin-top: 0;">🔒 Security Alert</h2>
      <p style="color: #3f3f46; font-size: 16px;">Hello <strong>${name}</strong>,</p>
      <p style="color: #3f3f46; font-size: 15px; line-height: 1.5;">
        Your LearnOps account password was successfully changed.
      </p>
      <div style="background-color: #f4f4f5; padding: 16px; border-radius: 12px; margin: 20px 0;">
        <p style="margin: 0; color: #71717a; font-size: 14px;">
          If you performed this action, no further action is required. If you did <strong>not</strong> request this change, please reset your password immediately or contact our support team.
        </p>
      </div>
      <hr style="border: none; border-top: 1px solid #e4e4e7; margin: 24px 0;" />
      <p style="color: #a1a1aa; font-size: 13px; margin: 0;">LearnOps DevOps Platform &bull; Security Team</p>
    </div>
  `;

  return sendEmail({ to: toEmail, subject, text, html });
}

/**
 * Send preference-driven notification email (e.g. weekly summary, achievement, etc.)
 */
export async function sendPreferenceNotification(
  toEmail: string,
  type: 'weekly_summary' | 'achievement_emails' | 'new_courses' | 'product_updates',
  title: string,
  content: string
): Promise<boolean> {
  const subject = `[LearnOps] ${title}`;
  const text = `${title}\n\n${content}\n\nYou can manage your notification preferences in settings.`;
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e4e4e7; rounded: 16px;">
      <h2 style="color: #6366f1; margin-top: 0;">LearnOps Notification</h2>
      <h3 style="color: #18181b;">${title}</h3>
      <p style="color: #3f3f46; font-size: 15px; line-height: 1.6;">${content}</p>
      <hr style="border: none; border-top: 1px solid #e4e4e7; margin: 24px 0;" />
      <p style="color: #a1a1aa; font-size: 13px; margin: 0;">You received this because of your LearnOps notification settings.</p>
    </div>
  `;

  return sendEmail({ to: toEmail, subject, text, html });
}
