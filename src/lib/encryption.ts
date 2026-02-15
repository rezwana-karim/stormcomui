/**
 * Unified Credential Encryption Utilities
 *
 * Provides AES-256-CBC encryption for securing third-party credentials at rest.
 * Replaces per-integration encryption with a single, shared implementation.
 *
 * SECURITY:
 * - Encryption key must be 32 bytes (64 hex characters)
 * - Store key in CREDENTIALS_ENCRYPTION_KEY (or FACEBOOK_ENCRYPTION_KEY for backward compat)
 * - Never log or expose decrypted credentials
 * - Rotate keys periodically
 */

import crypto from 'crypto';

const ALGORITHM = 'aes-256-cbc';
const IV_LENGTH = 16;

function getEncryptionKey(): Buffer {
  const key =
    process.env.CREDENTIALS_ENCRYPTION_KEY ||
    process.env.FACEBOOK_ENCRYPTION_KEY;

  if (!key) {
    throw new Error(
      'CREDENTIALS_ENCRYPTION_KEY environment variable is not set. ' +
        'Generate with: node -e "console.log(crypto.randomBytes(32).toString(\'hex\'))"'
    );
  }

  if (key.length !== 64) {
    throw new Error(
      `CREDENTIALS_ENCRYPTION_KEY must be 64 hex characters (32 bytes). Current length: ${key.length}`
    );
  }

  return Buffer.from(key, 'hex');
}

/**
 * Encrypt a plaintext string using AES-256-CBC.
 * Returns format "iv:encryptedData" in hex.
 */
export function encryptCredential(text: string): string {
  if (!text) {
    throw new Error('Cannot encrypt empty string');
  }

  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([
    cipher.update(text, 'utf8'),
    cipher.final(),
  ]);

  return `${iv.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Decrypt an encrypted string from "iv:encryptedData" format.
 */
export function decryptCredential(encryptedText: string): string {
  if (!encryptedText || !encryptedText.includes(':')) {
    throw new Error(
      'Invalid encrypted text format. Expected "iv:encryptedData"'
    );
  }

  const [ivHex, encryptedHex] = encryptedText.split(':');

  if (!ivHex || !encryptedHex) {
    throw new Error('Invalid encrypted text format. Missing IV or data');
  }

  const key = getEncryptionKey();
  const iv = Buffer.from(ivHex, 'hex');
  const encrypted = Buffer.from(encryptedHex, 'hex');

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);

  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]);

  return decrypted.toString('utf8');
}

/**
 * Check whether a value looks like an encrypted credential ("hexIV:hexData").
 */
export function isEncryptedCredential(text: string): boolean {
  if (!text || !text.includes(':')) {
    return false;
  }

  const [ivHex, encryptedHex] = text.split(':');
  const hexRegex = /^[0-9a-f]+$/i;

  return (
    ivHex.length === IV_LENGTH * 2 &&
    hexRegex.test(ivHex) &&
    encryptedHex.length > 0 &&
    hexRegex.test(encryptedHex)
  );
}

/**
 * Encrypt a JSON-serializable object (e.g., SSLCommerz config).
 */
export function encryptJsonCredential(data: Record<string, unknown>): string {
  return encryptCredential(JSON.stringify(data));
}

/**
 * Decrypt a credential back to a parsed object.
 */
export function decryptJsonCredential<T = Record<string, unknown>>(
  encryptedText: string
): T {
  const json = decryptCredential(encryptedText);
  return JSON.parse(json) as T;
}
