import { buildAccountEmail } from './email-templates';
import axios from 'axios';
import { logger } from '../config/logger';

interface EmailOptions {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/** Send via HTTPS: Render free services block the standard SMTP ports. */
export async function sendEmail({ to, subject, text, html }: EmailOptions): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim() || 'LearnOps <no-reply@learnops.dev>';
  if (!apiKey) {
    logger.error('Email delivery unavailable: RESEND_API_KEY is not configured');
    return false;
  }

  try {
    const { data } = await axios.post<{ id?: string }>(
      'https://api.resend.com/emails',
      { from, to: [to], subject, text, html },
      {
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        timeout: 10000,
        maxRedirects: 0,
      }
    );
    if (typeof data?.id !== 'string' || !data.id) {
      logger.error('Resend returned no email ID');
      return false;
    }
    logger.info({ messageId: data.id, provider: 'resend' }, 'Email accepted for delivery');
    return true;
  } catch (err) {
    // Axios errors include request headers and message bodies. Never log them,
    // provider response bodies, or subjects: these can contain credentials/OTPs.
    const status = axios.isAxiosError(err) ? err.response?.status : undefined;
    logger.error({ provider: 'resend', status }, 'Email delivery failed; check Resend configuration and service status');
    return false;
  }
}

export async function sendPasswordChangedEmail(toEmail: string, displayName?: string): Promise<boolean> {
  return sendEmail({ to: toEmail, ...buildAccountEmail('passwordChanged', displayName) });
}

export async function sendVerificationCodeEmail(toEmail: string, code: string, displayName?: string): Promise<boolean> {
  return sendEmail({ to: toEmail, ...buildAccountEmail('verification', displayName, code) });
}

export async function sendRegistrationVerificationEmail(toEmail: string, code: string, displayName?: string): Promise<boolean> {
  return sendEmail({ to: toEmail, ...buildAccountEmail('registration', displayName, code) });
}
