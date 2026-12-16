import crypto from 'crypto';

/** The OAuth client ID from Google Cloud. Public: it is also shown in the browser. */
export function googleClientId(): string | null {
  return process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || null;
}

export interface GoogleProfile {
  sub: string;
  email: string;
  name: string;
}

type Jwk = crypto.JsonWebKey & { kid: string };
let keyCache: { keys: Jwk[]; expires: number } | null = null;

async function googleKeys(): Promise<Jwk[]> {
  if (keyCache && keyCache.expires > Date.now()) return keyCache.keys;
  const res = await fetch('https://www.googleapis.com/oauth2/v3/certs', { cache: 'no-store' });
  if (!res.ok) throw new Error(`Google keys: ${res.status}`);
  const { keys } = (await res.json()) as { keys: Jwk[] };
  const maxAge = Number(/max-age=(\d+)/.exec(res.headers.get('cache-control') || '')?.[1] || 3600);
  keyCache = { keys, expires: Date.now() + maxAge * 1000 };
  return keys;
}

function b64url(part: string): Buffer {
  return Buffer.from(part.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
}

/**
 * Checks a Google ID token (the "credential" from the Sign in with Google button):
 * the RS256 signature against Google's published keys, the issuer, the audience
 * (our client ID), the expiry, and that Google has verified the email.
 */
export async function verifyGoogleIdToken(idToken: string): Promise<GoogleProfile | null> {
  const clientId = googleClientId();
  if (!clientId) return null;

  const parts = idToken.split('.');
  if (parts.length !== 3) return null;
  const [h, p, s] = parts;

  let header: { alg?: string; kid?: string };
  let payload: Record<string, unknown>;
  try {
    header = JSON.parse(b64url(h).toString('utf8'));
    payload = JSON.parse(b64url(p).toString('utf8'));
  } catch {
    return null;
  }
  if (header.alg !== 'RS256' || !header.kid) return null;

  let keys = await googleKeys();
  let jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) {
    keyCache = null; // Google rotated its keys: fetch them once more
    keys = await googleKeys();
    jwk = keys.find((k) => k.kid === header.kid);
  }
  if (!jwk) return null;

  const key = crypto.createPublicKey({ key: jwk, format: 'jwk' });
  const valid = crypto.verify('RSA-SHA256', Buffer.from(`${h}.${p}`), key, b64url(s));
  if (!valid) return null;

  const now = Math.floor(Date.now() / 1000);
  const iss = payload.iss;
  if (iss !== 'accounts.google.com' && iss !== 'https://accounts.google.com') return null;
  if (payload.aud !== clientId) return null;
  if (typeof payload.exp !== 'number' || payload.exp < now - 60) return null;
  if (payload.email_verified !== true && payload.email_verified !== 'true') return null;
  if (typeof payload.sub !== 'string' || typeof payload.email !== 'string') return null;

  return {
    sub: payload.sub,
    email: payload.email.toLowerCase(),
    name: typeof payload.name === 'string' && payload.name.trim() ? payload.name.trim() : payload.email.split('@')[0],
  };
}
