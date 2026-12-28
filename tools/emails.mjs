/* The emails Supabase sends for KaaTia. Run "node tools/emails.mjs" after a change here, then paste the files of supabase/emails into
   Supabase > Authentication > Emails. Tables and inline styles, because mail apps ignore most other CSS. {{ .Something }} is filled in by Supabase. */
import fs from 'node:fs';
const F = 'font-family:Figtree,Helvetica,Arial,sans-serif', link = type => `https://kaatia.com/confirm?t={{ .TokenHash }}&amp;type=${type}`, NEXT = '&amp;next={{ .RedirectTo }}', HELP = '<a href="mailto:support@kaatia.com" style="color:#ecca8a">support@kaatia.com</a>';
const p = t => `<p style="margin:0 0 18px;${F};font-size:17px;line-height:1.55;color:#ded7cb">${t}</p>`;
const button = (t, type) => `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 24px"><tr><td bgcolor="#ecca8a" style="border-radius:14px"><a href="${link(type)}${NEXT}" style="display:inline-block;padding:15px 30px;${F};font-size:17px;font-weight:bold;color:#22303a;text-decoration:none;border-radius:14px">${t}</a></td></tr></table>`;
const backup = type => `<p style="margin:0 0 18px;${F};font-size:14px;line-height:1.5;color:#b5b3b1">Button not working? Copy this link into your browser:<br><a href="${link(type)}${NEXT}" style="color:#93c4b8;word-break:break-all">${link(type)}</a></p>`;
const code = `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 24px"><tr><td bgcolor="#1b2733" style="border-radius:14px;padding:16px 28px;font-family:Consolas,Menlo,monospace;font-size:32px;font-weight:bold;letter-spacing:6px;color:#ecca8a">{{ .Token }}</td></tr></table>`;
const box = t => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 20px"><tr><td bgcolor="#1b2733" style="border-radius:14px;padding:16px 20px;${F};font-size:16px;line-height:1.6;color:#f7eddd;word-break:break-word">${t}</td></tr></table>`;
const wasnt = t => p(`<b style="color:#f7eddd">Wasn’t you?</b> ${t}`), quiet = 'You can ignore this email, and nothing will change.', act = `Reset your password on <a href="{{ .SiteURL }}" style="color:#ecca8a">KaaTia</a> right away, then write to ${HELP}.`;
export const EMAILS = [
  ['confirm-sign-up', 'Confirm sign up', 'Welcome to KaaTia! Confirm your email', 'One tap and your account is ready.', 'You’re almost in', p('Welcome to KaaTia! Confirm your email address and your account is ready. Then you can rate what you play, crown your favorites and build your player card.') + button('Confirm my email', 'email') + backup('email') + p(`Didn’t sign up? ${quiet}`)],
  ['invite-user', 'Invite user', 'You’re invited to KaaTia', 'Rate games, crown your favorites, and build your player card.', 'You’re invited', p('Someone at KaaTia saved you a spot. Rate the games you play, crown the greatest of all time, and build a player card that shows it all.') + button('Join KaaTia', 'invite') + backup('invite') + p(`Not interested? ${quiet}`)],
  ['magic-link', 'Magic link or OTP', 'Your KaaTia login link', 'Use it once to log in.', 'Ready to log in?', p('Tap the button to log in to KaaTia. The link works once and runs out soon.') + button('Log in', 'magiclink') + p('Or type this code:') + code + p(`Didn’t ask for this? ${quiet}`)],
  ['change-email', 'Change email address', 'Confirm your new email for KaaTia', 'Confirm the change to finish it.', 'Confirm your new email', p('You asked to change the email address of your KaaTia account.') + box('From: {{ .Email }}<br>To: <b>{{ .NewEmail }}</b>') + button('Confirm the change', 'email_change') + backup('email_change') + wasnt(`Don’t press the button. Write to ${HELP}.`)],
  ['reset-password', 'Reset password', 'Reset your KaaTia password', 'Choose a new password.', 'Forgot your password?', p('It happens. Tap the button to choose a new one. The link works once and runs out soon.') + button('Choose a new password', 'recovery') + backup('recovery') + p('Didn’t ask for this? You can ignore this email, and your password stays the same.')],
  ['reauthentication', 'Reauthentication', '{{ .Token }} is your KaaTia code', 'Type it on KaaTia to go on.', 'Is it really you?', p('Type this code on KaaTia to continue. It runs out soon.') + code + p('Never share this code. We will never ask you for it.') + wasnt(act)],
  ['password-changed', 'Password changed', 'Your KaaTia password was changed', 'If this was you, all is well.', 'Your password was changed', p('The password of your KaaTia account ({{ .Email }}) was just changed. If that was you, there’s nothing else to do.') + wasnt(act)],
  ['email-changed', 'Email address changed', 'Your KaaTia email was changed', 'If this was you, all is well.', 'Your email was changed', p('The email address of your KaaTia account was just changed.') + box('From: {{ .OldEmail }}<br>To: <b>{{ .Email }}</b>') + wasnt(`Write to ${HELP} right away.`)],
  ['phone-changed', 'Phone number changed', 'Your KaaTia phone number was changed', 'If this was you, all is well.', 'Your phone number was changed', p('The phone number of your KaaTia account was just changed.') + box('From: {{ .OldPhone }}<br>To: <b>{{ .Phone }}</b>') + wasnt(act)],
  ['sign-in-linked', 'Sign-in method linked', 'A new way to log in to KaaTia was added', 'If this was you, all is well.', 'New way to log in', p('You can now log in to KaaTia with this account too:') + box('<b style="text-transform:capitalize">{{ .Provider }}</b><br>{{ .Email }}') + wasnt(act)],
  ['sign-in-removed', 'Sign-in method removed', 'A way to log in to KaaTia was removed', 'If this was you, all is well.', 'A login was removed', p('This can no longer be used to log in to your KaaTia account:') + box('<b style="text-transform:capitalize">{{ .Provider }}</b><br>{{ .Email }}') + wasnt(act)],
  ['mfa-added', 'MFA method added', 'Extra login protection was added on KaaTia', 'If this was you, all is well.', 'Extra protection is on', p('A new way to check that it’s really you was added to your KaaTia account:') + box('<b>{{ .FactorType }}</b>') + wasnt(act)],
  ['mfa-removed', 'MFA method removed', 'Extra login protection was removed on KaaTia', 'If this was you, all is well.', 'Extra protection was removed', p('This way to check that it’s really you was removed from your KaaTia account:') + box('<b>{{ .FactorType }}</b>') + wasnt(act)]
].map(([id, name, subject, peek, title, body]) => ({id, name, subject, html: `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>${title}</title></head>
<body style="margin:0;padding:0;background-color:#1a2530" bgcolor="#1a2530">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${peek}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#1a2530" style="background-color:#1a2530"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#2c3545" style="max-width:560px;background-color:#2c3545;border-radius:24px;overflow:hidden">
<tr><td bgcolor="#262a45" align="center" style="${F};font-size:34px;font-weight:bold;color:#ecca8a"><a href="{{ .SiteURL }}" style="color:#ecca8a;text-decoration:none"><img src="https://kaatia.com/651dc6b515e1f33390a1b9e1.jpg" width="560" alt="KaaTia" style="display:block;width:100%;max-width:560px;height:auto;border:0"></a></td></tr>
<tr><td align="left" style="padding:32px 32px 16px">
<h1 style="margin:0 0 16px;${F};font-size:30px;line-height:1.15;font-weight:bold;color:#f7eddd">${title}</h1>
${body}
</td></tr>
</table>
<p style="margin:20px 0 0;${F};font-size:13px;line-height:1.6;color:#a3a6a8">KaaTia, where players crown the greatest games.<br><a href="https://kaatia.com" style="color:#a3a6a8">kaatia.com</a> &nbsp; <a href="https://kaatia.com/privacy" style="color:#a3a6a8">Privacy</a> &nbsp; <a href="mailto:support@kaatia.com" style="color:#a3a6a8">Support</a></p>
</td></tr></table>
</body>
</html>
`}));
if (process.argv[1]?.endsWith('emails.mjs')) { for (const e of EMAILS) fs.writeFileSync(`supabase/emails/${e.id}.html`, e.html); fs.writeFileSync('supabase/emails/subjects.md', EMAILS.map(e => `- **${e.name}** (\`${e.id}.html\`): ${e.subject}`).join('\n') + '\n') }
