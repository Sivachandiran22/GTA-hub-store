import { createHash, createHmac, randomBytes } from 'crypto';

/**
 * Cloudflare R2 storage (S3-compatible), signed with AWS Signature V4.
 *
 * Two buckets:
 *  - R2_PUBLIC_BUCKET: images anyone may see, served from R2_PUBLIC_URL.
 *  - R2_PRIVATE_BUCKET: paid ZIPs. Never public; reachable only through
 *    short-lived signed links handed out by /api/downloads/[token].
 *
 * Paid files are stored in the database as "r2:<key>" so the bucket
 * location is never exposed.
 */

const REGION = 'auto';
const SERVICE = 's3';

interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  privateBucket: string;
  publicBucket: string;
  publicUrl: string;
}

export function getR2Config(): R2Config | null {
  const {
    R2_ACCOUNT_ID,
    R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY,
    R2_PRIVATE_BUCKET,
    R2_PUBLIC_BUCKET,
    R2_PUBLIC_URL,
  } = process.env;
  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_PRIVATE_BUCKET || !R2_PUBLIC_BUCKET || !R2_PUBLIC_URL) {
    return null;
  }
  return {
    accountId: R2_ACCOUNT_ID,
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
    privateBucket: R2_PRIVATE_BUCKET,
    publicBucket: R2_PUBLIC_BUCKET,
    publicUrl: R2_PUBLIC_URL.replace(/\/+$/, ''),
  };
}

// RFC 3986 encoding as required by SigV4.
function encodeRfc3986(value: string): string {
  return encodeURIComponent(value).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
}

function sha256Hex(data: string): string {
  return createHash('sha256').update(data, 'utf8').digest('hex');
}

function hmac(key: Buffer | string, data: string): Buffer {
  return createHmac('sha256', key).update(data, 'utf8').digest();
}

/** Builds a pre-signed URL for one object operation (GET or PUT). */
function presign(
  cfg: R2Config,
  method: 'GET' | 'PUT',
  bucket: string,
  key: string,
  expiresInSeconds: number,
  extraQuery: Record<string, string> = {}
): string {
  const host = `${cfg.accountId}.r2.cloudflarestorage.com`;
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, ''); // YYYYMMDDTHHMMSSZ
  const dateStamp = amzDate.slice(0, 8);
  const scope = `${dateStamp}/${REGION}/${SERVICE}/aws4_request`;

  const canonicalUri = '/' + [bucket, ...key.split('/')].map(encodeRfc3986).join('/');

  const query: Record<string, string> = {
    'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
    'X-Amz-Credential': `${cfg.accessKeyId}/${scope}`,
    'X-Amz-Date': amzDate,
    'X-Amz-Expires': String(expiresInSeconds),
    'X-Amz-SignedHeaders': 'host',
    ...extraQuery,
  };
  const canonicalQuery = Object.keys(query)
    .sort()
    .map((k) => `${encodeRfc3986(k)}=${encodeRfc3986(query[k])}`)
    .join('&');

  const canonicalRequest = [method, canonicalUri, canonicalQuery, `host:${host}\n`, 'host', 'UNSIGNED-PAYLOAD'].join('\n');
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256Hex(canonicalRequest)].join('\n');

  const kDate = hmac('AWS4' + cfg.secretAccessKey, dateStamp);
  const kRegion = hmac(kDate, REGION);
  const kService = hmac(kRegion, SERVICE);
  const kSigning = hmac(kService, 'aws4_request');
  const signature = createHmac('sha256', kSigning).update(stringToSign, 'utf8').digest('hex');

  return `https://${host}${canonicalUri}?${canonicalQuery}&X-Amz-Signature=${signature}`;
}

/** Safe, unique object key: <folder>/<timestamp>-<random>-<clean-name>. */
export function makeObjectKey(folder: string, fileName: string): string {
  const clean = fileName.toLowerCase().replace(/[^a-z0-9.-]+/g, '-').replace(/^-+|-+$/g, '').slice(-80) || 'file';
  return `${folder}/${Date.now()}-${randomBytes(4).toString('hex')}-${clean}`;
}

export function publicUrlFor(cfg: R2Config, key: string): string {
  return `${cfg.publicUrl}/${key.split('/').map(encodeURIComponent).join('/')}`;
}

/** Signed URL the admin's browser uses to upload a file straight to R2. */
export function presignUpload(cfg: R2Config, visibility: 'public' | 'private', key: string): string {
  const bucket = visibility === 'public' ? cfg.publicBucket : cfg.privateBucket;
  return presign(cfg, 'PUT', bucket, key, 15 * 60);
}

/** Short-lived download link for a paid file, saved under `downloadName`. */
export function presignPrivateDownload(cfg: R2Config, key: string, downloadName: string, expiresInSeconds = 300): string {
  const safeName = downloadName.replace(/["\\\r\n]/g, '');
  return presign(cfg, 'GET', cfg.privateBucket, key, expiresInSeconds, {
    'response-content-disposition': `attachment; filename="${safeName}"`,
  });
}

/** Server-side upload (used to move old database images into R2). */
export async function putPublicObject(cfg: R2Config, key: string, body: Buffer, contentType: string): Promise<string> {
  const url = presign(cfg, 'PUT', cfg.publicBucket, key, 300);
  const res = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': contentType },
    body: new Uint8Array(body),
  });
  if (!res.ok) {
    throw new Error(`R2 upload failed (${res.status}): ${await res.text()}`);
  }
  return publicUrlFor(cfg, key);
}

export const R2_PREFIX = 'r2:';
