// Starter list of throwaway email domains. Not exhaustive: it only stops the
// most common ones. Add domains here when junk leads show up in the Sheet.
const DISPOSABLE = new Set([
  'mailinator.com', 'guerrillamail.com', 'guerrillamail.net', 'guerrillamail.org',
  'guerrillamail.biz', 'guerrillamail.de', 'grr.la', 'sharklasers.com', '10minutemail.com',
  '10minutemail.net', 'tempmail.com', 'temp-mail.org', 'tempail.com', 'tmpmail.org',
  'yopmail.com', 'yopmail.net', 'trashmail.com', 'throwawaymail.com', 'getnada.com',
  'maildrop.cc', 'dispostable.com', 'fakeinbox.com', 'mailnesia.com', 'mintemail.com',
  'mohmal.com', 'emailondeck.com', 'burnermail.io', 'spamgourmet.com', 'mailcatch.com',
  'moakt.com', 'discard.email', 'inboxkitten.com', 'anonbox.net', 'mytemp.email',
]);

export function isDisposableEmail(email) {
  const domain = String(email || '').trim().toLowerCase().split('@').pop();
  return DISPOSABLE.has(domain);
}
