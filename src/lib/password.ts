/** Shared by sign-up, password reset and their forms, so the browser and server agree. */
export const PASSWORD_HINT = 'At least 10 characters, with letters and at least one number.';

const COMMON = [
  'password', 'qwerty', 'letmein', 'welcome', 'admin', 'iloveyou', 'buffymods', 'buffy', 'gtahub', 'gta', 'fivem', 'abc', 'qwertyuiop', 'asdfgh',
];

/** Returns why a password is too weak, or null when it is fine. */
export function passwordProblem(password: string, email = '', name = ''): string | null {
  if (typeof password !== 'string' || password.length < 10) return 'Use at least 10 characters.';
  if (password.length > 128) return 'Use at most 128 characters.';
  if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) return 'Use both letters and at least one number.';
  const lower = password.toLowerCase();
  if (/^(.)\1+$/.test(password)) return 'Do not repeat one character.';
  // a common word plus some digits or symbols ("Password@123") is still easy to guess
  const letters = lower.replace(/[^a-z]/g, '');
  if (letters.length < 3 || COMMON.includes(letters) || COMMON.includes(lower)) return 'That password is too easy to guess.';
  const local = email.split('@')[0]?.toLowerCase() ?? '';
  if (local.length >= 4 && lower.includes(local)) return 'Do not use your email in the password.';
  const first = name.trim().split(/\s+/)[0]?.toLowerCase() ?? '';
  if (first.length >= 4 && lower.includes(first)) return 'Do not use your name in the password.';
  return null;
}
