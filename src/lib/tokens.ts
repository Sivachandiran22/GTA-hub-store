import { randomBytes } from 'crypto';

/** Unguessable download token (192 bits of randomness). */
export function newDownloadToken(): string {
  return `dl_${randomBytes(24).toString('base64url')}`;
}
