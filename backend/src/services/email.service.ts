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
 * Send a 6-digit Security One-Time Passcode (OTP) email for sensitive profile setting changes
 */
export async function sendVerificationCodeEmail(toEmail: string, code: string, displayName?: string): Promise<boolean> {
  const name = displayName || 'Learner';
  const subject = `🔑 ${code} is your LearnOps Security Verification Code`;
  const text = `Hello ${name},\n\nYour one-time security verification code is: ${code}\n\nThis code will expire in 10 minutes. If you did not request this update, please ignore this email.\n\n- The LearnOps Team`;
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e4e4e7; border-radius: 16px; background-color: #ffffff;">
      <h2 style="color: #18181b; margin-top: 0;">🔑 Security Verification Code</h2>
      <p style="color: #3f3f46; font-size: 15px;">Hello <strong>${name}</strong>,</p>
      <p style="color: #3f3f46; font-size: 15px; line-height: 1.5;">
        You requested a security sensitive change to your LearnOps account settings. Please use the following 6-digit code to authorize the update:
      </p>
      <div style="background-color: #f4f4f5; padding: 20px; border-radius: 12px; text-align: center; margin: 24px 0; border: 1px border-zinc-200;">
        <span style="font-family: monospace; font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #4f46e5;">${code}</span>
      </div>
      <p style="color: #71717a; font-size: 13px;">
        This code is valid for 10 minutes. Do not share this code with anyone.
      </p>
      <hr style="border: none; border-top: 1px solid #e4e4e7; margin: 24px 0;" />
      <p style="color: #a1a1aa; font-size: 12px; margin: 0;">LearnOps DevOps Platform &bull; Security Team</p>
    </div>
  `;

  return sendEmail({ to: toEmail, subject, text, html });
}

/**
 * Send a 6-digit registration verification email for new account sign-ups
 */
export async function sendRegistrationVerificationEmail(toEmail: string, code: string, displayName?: string): Promise<boolean> {
  const name = displayName || 'there';
  const subject = `${code} — Verify your LearnOps account`;
  const text = `Hello ${name},\n\nWelcome to LearnOps! Your account verification code is: ${code}\n\nThis code expires in 15 minutes. If you did not create this account, you can safely ignore this email.\n\n- The LearnOps Team`;
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e4e4e7; border-radius: 16px; background-color: #ffffff;">
      <h2 style="color: #18181b; margin-top: 0;">Welcome to LearnOps 🚀</h2>
      <p style="color: #3f3f46; font-size: 15px;">Hello <strong>${name}</strong>,</p>
      <p style="color: #3f3f46; font-size: 15px; line-height: 1.5;">
        Thanks for signing up! Enter the 6-digit code below to verify your email address and activate your account:
      </p>
      <div style="background-color: #f4f4f5; padding: 20px; border-radius: 12px; text-align: center; margin: 24px 0;">
        <span style="font-family: monospace; font-size: 36px; font-weight: bold; letter-spacing: 10px; color: #4f46e5;">${code}</span>
      </div>
      <p style="color: #71717a; font-size: 13px;">
        This code is valid for <strong>15 minutes</strong>. If you didn't create this account, you can safely ignore this email.
      </p>
      <hr style="border: none; border-top: 1px solid #e4e4e7; margin: 24px 0;" />
      <p style="color: #a1a1aa; font-size: 12px; margin: 0;">LearnOps DevOps Platform &bull; Account Verification</p>
    </div>
  `;

  return sendEmail({ to: toEmail, subject, text, html });
}
