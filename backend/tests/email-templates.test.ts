import { buildAccountEmail } from '../src/services/email-templates';

it.each([['registration', 15], ['verification', 10]] as const)('preserves %s code and expiry in both formats', (kind, minutes) => {
  const email = buildAccountEmail(kind, 'Learner', '012345');
  expect(email.text).toContain('012345');
  expect(email.html).toContain('>012345</p>');
  expect(email.text).toContain(`${minutes} minutes`);
  expect(email.html).toContain(`${minutes} minutes`);
});
it('escapes names as text rather than trusting HTML', () => {
  const email = buildAccountEmail('registration', '<img src=x onerror="alert(1)"> & User', '123456');
  expect(email.html).not.toContain('<img');
  expect(email.html).toContain('&lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp; User');
});
it('keeps password notifications separate from code emails', () => {
  const email = buildAccountEmail('passwordChanged');
  expect(email.html).toContain('Your password was changed.');
  expect(email.html).not.toContain('YOUR VERIFICATION CODE');
  expect(email.text).toContain('https://www.learnops.dev/contact');
  expect(email.html).not.toContain('undefined');
});
it.each(['123', '<script>', '1234567', undefined])('rejects invalid verification code %s', code => {
  expect(() => buildAccountEmail('registration', 'Learner', code)).toThrow('six-digit');
});
