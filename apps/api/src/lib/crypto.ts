import crypto from 'crypto';
import { env } from '../config/env';

const ALGORITHM = 'aes-256-gcm';
const IV_BYTES   = 12;
const TAG_BYTES  = 16;
const KEY_BYTES  = 32;

function getKey(): Buffer {
  const raw = Buffer.from(env.TOKEN_ENCRYPTION_KEY, 'base64');
  if (raw.length >= KEY_BYTES) return raw.subarray(0, KEY_BYTES);
  // Stretch short keys for dev convenience — not for production
  return crypto.createHash('sha256').update(raw).digest();
}

/** Encrypt a plaintext string. Returns a base64 string safe to store in DB. */
export function encrypt(plaintext: string): string {
  const key       = getKey();
  const iv        = crypto.randomBytes(IV_BYTES);
  const cipher    = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag       = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString('base64');
}

/** Decrypt a base64 ciphertext produced by `encrypt`. */
export function decrypt(ciphertext: string): string {
  const key     = getKey();
  const buf     = Buffer.from(ciphertext, 'base64');
  const iv      = buf.subarray(0, IV_BYTES);
  const tag     = buf.subarray(IV_BYTES, IV_BYTES + TAG_BYTES);
  const data    = buf.subarray(IV_BYTES + TAG_BYTES);
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);
  return decipher.update(data).toString('utf8') + decipher.final('utf8');
}
