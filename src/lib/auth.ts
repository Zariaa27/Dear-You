export function parseAllowedEmails(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isEmailAllowed(email: string | null | undefined, rawAllowlist = process.env.NEXT_PUBLIC_ALLOWED_EMAILS): boolean {
  if (!email) return false;
  const allowlist = parseAllowedEmails(rawAllowlist);
  // If no allowlist is configured yet (local demo), allow demo emails only
  if (allowlist.length === 0) return false;
  return allowlist.includes(email.trim().toLowerCase());
}

export function verifyPasscode(input: string, expected = process.env.NEXT_PUBLIC_APP_PASSCODE): boolean {
  if (!expected) return true;
  return input.trim() === expected.trim();
}
