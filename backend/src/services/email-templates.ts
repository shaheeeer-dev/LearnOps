/** Shared, image-independent transactional email design. Inline styles and tables
 * keep the core layout usable even when a mail client strips the media query. */
export type EmailKind = 'registration' | 'verification' | 'passwordChanged';

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[character]!));
}

export function buildAccountEmail(kind: EmailKind, displayName?: string, code?: string) {
  const name = displayName?.trim() || 'Learner';
  const registration = kind === 'registration';
  const changed = kind === 'passwordChanged';
  if (!changed && !/^\d{6}$/.test(code || '')) throw new Error('A six-digit verification code is required');
  const minutes = registration ? 15 : 10;
  const label = registration ? 'ACCOUNT VERIFICATION' : 'ACCOUNT SECURITY';
  const title = registration ? 'Your next chapter starts here.' : changed ? 'Your password was changed.' : 'A quick security check.';
  const intro = registration
    ? 'You’re one step away from hands-on DevOps learning. Enter this code in your open LearnOps signup window to verify your email.'
    : changed
      ? 'The password for your LearnOps account has been updated. If you made this change, you’re all set.'
      : 'You requested a change to your account settings. Enter this code in your open LearnOps window to confirm it’s you.';
  const security = registration
    ? 'Didn’t sign up? You can safely ignore this email. Your account won’t be activated without verification.'
    : changed
      ? 'If you didn’t make this change, contact LearnOps support immediately for help securing your account.'
      : 'Didn’t request this change? Don’t share or enter this code. You can safely ignore this email.';
  const subject = registration ? `${code} — Verify your LearnOps account`
    : changed ? 'Your LearnOps password was changed' : `${code} — Confirm your LearnOps account change`;
  const preheader = changed ? 'A security update for your LearnOps account. Review this change.'
    : `Your verification code expires in ${minutes} minutes. Never share it with anyone.`;
  const text = `Hi ${name},\n\n${intro}\n\n${changed ? '' : `Your verification code: ${code}\nExpires in ${minutes} minutes. Use it once and never share it.\n\n`}${security}\n\n${changed ? 'Contact support: https://www.learnops.dev/contact\n' : ''}LearnOps — Learn. Practice. Build.\nhttps://www.learnops.dev`;
  const panel = changed ? `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F6F3FF;border:1px solid #e7dffd;border-radius:12px;">
      <tr><td style="padding:24px;"><p style="margin:0 0 8px;color:#6F41EC;font-size:12px;line-height:18px;font-weight:700;letter-spacing:1px;">PASSWORD UPDATED</p>
      <p style="margin:0;color:#18181b;font-size:16px;line-height:25px;">Your new password is ready to use the next time you sign in.</p></td></tr>
    </table>` : `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F6F3FF;border:1px solid #e7dffd;border-radius:12px;">
      <tr><td align="center" style="padding:24px 12px;">
        <p style="margin:0 0 14px;color:#6F41EC;font-size:11px;line-height:18px;font-weight:700;letter-spacing:1.8px;">YOUR VERIFICATION CODE</p>
        <p class="otp" style="margin:0;color:#18181b;font-family:Consolas,'Courier New',monospace;font-size:38px;line-height:48px;font-weight:700;letter-spacing:7px;">${code}</p>
        <p style="margin:12px 0 0;color:#595263;font-size:13px;line-height:21px;">Valid for <strong>${minutes} minutes</strong> &nbsp;&middot;&nbsp; One-time use</p>
      </td></tr>
    </table>`;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${escapeHtml(changed ? 'LearnOps account security' : 'LearnOps email verification')}</title>
<style>@media only screen and (max-width:480px){.outer{padding:20px 12px!important}.content{padding:28px 22px!important}.headline{font-size:28px!important;line-height:35px!important}.otp{font-size:32px!important;letter-spacing:5px!important}}</style></head>
<body style="margin:0;padding:0;background:#f5f5f7;color:#18181b;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;-webkit-text-size-adjust:100%;">
<div style="display:none;font-size:1px;line-height:1px;color:#f5f5f7;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f7;"><tr><td class="outer" align="center" style="padding:40px 16px;">
<!--[if mso]><table role="presentation" width="600" align="center"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
<tr><td style="padding:0 4px 22px;"><a href="https://www.learnops.dev" style="text-decoration:none;color:#18181b;font-size:24px;line-height:32px;font-weight:800;letter-spacing:-1px;">Learn<span style="color:#6F41EC;">Ops</span></a><p style="margin:3px 0 0;color:#71717a;font-size:12px;line-height:18px;">Learn. Practice. Build.</p></td></tr>
<tr><td style="background:#ffffff;border:1px solid #e4e4e7;border-radius:16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="background:#18181b;padding:20px 28px;border-radius:15px 15px 0 0;border-top:4px solid #6F41EC;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="font-family:Consolas,'Courier New',monospace;color:#bfa8ff;font-size:20px;font-weight:700;">&gt;_</td><td align="right" style="color:#e4e4e7;font-size:10px;line-height:16px;letter-spacing:1.5px;font-weight:700;">${label}</td></tr></table></td></tr>
<tr><td class="content" style="padding:36px;">
<h1 class="headline" style="margin:0 0 24px;color:#18181b;font-size:34px;line-height:41px;letter-spacing:-1px;font-weight:750;">${title}</h1>
<p style="margin:0 0 12px;font-size:15px;line-height:25px;color:#3f3f46;overflow-wrap:anywhere;">Hi ${escapeHtml(name)},</p>
<p style="margin:0 0 24px;font-size:15px;line-height:25px;color:#52525b;">${intro}</p>
${panel}
${changed ? '' : '<p style="margin:16px 0 0;font-size:12px;line-height:20px;color:#71717a;text-align:center;">Keep this code private. LearnOps will never ask you to share it.</p>'}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding-top:28px;"><p style="border-top:1px solid #ededf0;margin:0;padding-top:22px;color:#71717a;font-size:13px;line-height:21px;">${security}</p></td></tr></table>
${changed ? '<p style="margin:18px 0 0;"><a href="https://www.learnops.dev/contact" style="color:#6F41EC;font-size:14px;line-height:22px;font-weight:600;text-decoration:underline;">Contact support &rarr;</a></p>' : ''}
</td></tr></table></td></tr>
<tr><td align="center" style="padding:24px 16px 0;"><p style="margin:0;color:#71717a;font-size:12px;line-height:20px;">Hands-on learning. Real-world DevOps.</p><p style="margin:8px 0 0;font-size:12px;line-height:20px;"><a href="https://www.learnops.dev" style="color:#6F41EC;text-decoration:none;">learnops.dev</a><span style="color:#a1a1aa;"> &nbsp;&middot;&nbsp; </span><a href="https://www.learnops.dev/contact" style="color:#71717a;text-decoration:underline;">Get help</a></p></td></tr>
</table><!--[if mso]></td></tr></table><![endif]-->
</td></tr></table></body></html>`;
  return { subject, text, html };
}
