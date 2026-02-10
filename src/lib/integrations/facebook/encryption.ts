/**
 * Token Encryption Utilities for Facebook Integration
 * 
 * Provides AES-256-CBC encryption for securing OAuth tokens at rest.
 * 
 * CRITICAL SECURITY:
 * - Encryption key must be 32 bytes (64 hex characters)
 * - Store key in FACEBOOK_ENCRYPTION_KEY environment variable
 * - Never log or expose encrypted tokens
 * - Rotate keys periodically
 * 
 * @module lib/integrations/facebook/encryption
 */

import crypto from 'crypto';

const ALGORITHM = 'aes-256-cbc';
const IV_LENGTH = 16; // AES block size

/**
 * Get encryption key from environment
 * Throws if key is not configured
 */
function getEncryptionKey(): Buffer {
  const key = process.env.FACEBOOK_ENCRYPTION_KEY;
  
  if (!key) {
    throw new Error(
      'FACEBOOK_ENCRYPTION_KEY environment variable is not set. ' +
      'Generate with: node -e "console.log(crypto.randomBytes(32).toString(\'hex\'))"'
    );
  }
  
  if (key.length !== 64) {
    throw new Error(
      'FACEBOOK_ENCRYPTION_KEY must be 64 hex characters (32 bytes). ' +
      `Current length: ${key.length}`
    );
  }
  
  return Buffer.from(key, 'hex');
}

/**
 * Encrypt a string (typically an access token)
 * 
 * @param text - Plain text to encrypt
 * @returns Encrypted string in format "iv:encryptedData" (hex)
 * 
 * @example
 * const encrypted = encrypt("EAABsbCS1iHgBAO...");
 * // Returns: "a1b2c3d4....:e5f6g7h8...."
 */
export function encrypt(text: string): string {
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
  
  // Return format: iv:encryptedData (both hex encoded)
  return `${iv.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Decrypt an encrypted string
 * 
 * @param encryptedText - Encrypted string in format "iv:encryptedData"
 * @returns Decrypted plain text
 * 
 * @example
 * const decrypted = decrypt("a1b2c3d4....:e5f6g7h8....");
 * // Returns: "EAABsbCS1iHgBAO..."
 */
export function decrypt(encryptedText: string): string {
  if (!encryptedText || !encryptedText.includes(':')) {
    throw new Error('Invalid encrypted text format. Expected "iv:encryptedData"');
  }
  
  const [ivHex, encryptedHex] = encryptedText.split(':');
  
  if (!ivHex || !encryptedHex) {
    throw new Error('Invalid encrypted text format. Missing IV or encrypted data');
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
 * Validate if a string appears to be encrypted
 * 
 * @param text - String to check
 * @returns true if format matches "hexIV:hexEncrypted"
 */
export function isEncrypted(text: string): boolean {
  if (!text || !text.includes(':')) {
    return false;
  }
  
  const [ivHex, encryptedHex] = text.split(':');
  
  // Check if both parts are valid hex strings
  const hexRegex = /^[0-9a-f]+$/i;
  return (
    ivHex.length === IV_LENGTH * 2 && // IV is 16 bytes = 32 hex chars
    hexRegex.test(ivHex) &&
    encryptedHex.length > 0 &&
    hexRegex.test(encryptedHex)
  );
}

/**
 * Generate appsecret_proof for enhanced API security
 * 
 * Facebook recommends including this with all Graph API requests
 * to prevent token hijacking.
 * 
 * @param accessToken - Access token (plain text, not encrypted)
 * @param appSecret - Facebook App Secret
 * @returns HMAC-SHA256 hash (hex)
 * 
 * @example
 * const proof = generateAppSecretProof(token, APP_SECRET);
 * const url = `https://graph.facebook.com/v21.0/me?access_token=${token}&appsecret_proof=${proof}`;
 */
export function generateAppSecretProof(
  accessToken: string,
  appSecret: string
): string {
  if (!accessToken || !appSecret) {
    throw new Error('Access token and app secret are required');
  }
  
  return crypto
    .createHmac('sha256', appSecret)
    .update(accessToken)
    .digest('hex');
}

