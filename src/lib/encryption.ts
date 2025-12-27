/**
 * Encryption Utility Module
 * 
 * Provides AES-256-GCM encryption for sensitive data like access tokens.
 * Uses authenticated encryption to prevent tampering.
 * 
 * @module lib/encryption
 */

import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;

/**
 * Get the encryption key from environment.
 * Key must be 32 bytes (256 bits) for AES-256.
 */
function getEncryptionKey(): Buffer {
  // Check both TOKEN_ENCRYPTION_KEY and ENCRYPTION_KEY for flexibility
  const key = process.env.TOKEN_ENCRYPTION_KEY || process.env.ENCRYPTION_KEY;
  
  if (!key) {
    // In development, use a fallback key (NOT for production!)
    if (process.env.NODE_ENV === 'development') {
      console.warn('⚠️ TOKEN_ENCRYPTION_KEY/ENCRYPTION_KEY not set, using development fallback');
      return crypto.scryptSync('dev-secret-key', 'salt', 32);
    }
    throw new Error('TOKEN_ENCRYPTION_KEY environment variable is required');
  }
  
  // Key can be provided as hex string (64 chars) or raw (32 chars)
  if (key.length === 64) {
    return Buffer.from(key, 'hex');
  } else if (key.length === 32) {
    return Buffer.from(key, 'utf8');
  }
  
  // Derive key from provided string using scrypt
  return crypto.scryptSync(key, 'stormcom-salt', 32);
}

/**
 * Encrypt a string using AES-256-GCM
 * 
 * @param plaintext - The string to encrypt
 * @returns Encrypted string in format: iv:authTag:ciphertext (all hex)
 */
export function encrypt(plaintext: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  
  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  const authTag = cipher.getAuthTag();
  
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

/**
 * Decrypt a string encrypted with encrypt()
 * 
 * @param encryptedData - Encrypted string in format: iv:authTag:ciphertext
 * @returns Original plaintext string
 * @throws Error if decryption fails (tampered data or wrong key)
 */
export function decrypt(encryptedData: string): string {
  const key = getEncryptionKey();
  const parts = encryptedData.split(':');
  
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted data format');
  }
  
  const [ivHex, authTagHex, ciphertext] = parts;
  
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  
  if (iv.length !== IV_LENGTH || authTag.length !== AUTH_TAG_LENGTH) {
    throw new Error('Invalid encrypted data: wrong IV or auth tag length');
  }
  
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  
  let decrypted = decipher.update(ciphertext, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  
  return decrypted;
}

/**
 * Check if a string looks like encrypted data
 */
export function isEncrypted(data: string): boolean {
  const parts = data.split(':');
  if (parts.length !== 3) return false;
  
  const [ivHex, authTagHex] = parts;
  return ivHex.length === IV_LENGTH * 2 && authTagHex.length === AUTH_TAG_LENGTH * 2;
}

/**
 * Encrypt a token only if it's not already encrypted
 */
export function encryptIfNeeded(token: string): string {
  if (isEncrypted(token)) {
    return token;
  }
  return encrypt(token);
}

/**
 * Decrypt a token only if it appears to be encrypted
 */
export function decryptIfNeeded(token: string): string {
  if (!isEncrypted(token)) {
    return token;
  }
  return decrypt(token);
}

/**
 * Generate a new random encryption key (for setup)
 * @returns 64-character hex string (256 bits)
 */
export function generateEncryptionKey(): string {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Hash user data for Facebook CAPI (SHA256, lowercase)
 * @param value - PII value to hash (email, phone, etc.)
 * @returns SHA256 hash of lowercased, trimmed value
 */
export function hashForFacebook(value: string): string {
  return crypto
    .createHash('sha256')
    .update(value.toLowerCase().trim())
    .digest('hex');
}
