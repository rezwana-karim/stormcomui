// src/lib/encryption.ts
// Secure encryption/decryption for sensitive data like API keys
// Uses AES-256-GCM for authenticated encryption

import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;
const SALT_LENGTH = 32;

/**
 * Get encryption key from environment or generate one
 * In production, this should be set via ENCRYPTION_KEY environment variable
 */
function getEncryptionKey(): Buffer {
  const envKey = process.env.ENCRYPTION_KEY;
  
  if (envKey) {
    // If key is provided as hex string
    if (envKey.length === 64) {
      return Buffer.from(envKey, 'hex');
    }
    // If key is provided as base64
    if (envKey.length === 44) {
      return Buffer.from(envKey, 'base64');
    }
    // Derive key from passphrase
    return crypto.scryptSync(envKey, 'stormcom-salt', 32);
  }
  
  // Fallback to NEXTAUTH_SECRET if ENCRYPTION_KEY not set
  const fallbackKey = process.env.NEXTAUTH_SECRET || 'default-dev-key-not-for-production';
  return crypto.scryptSync(fallbackKey, 'stormcom-encryption', 32);
}

/**
 * Encrypt a string value
 * Returns base64 encoded string containing: salt + iv + authTag + encrypted data
 */
export function encrypt(plaintext: string): string {
  if (!plaintext) return '';
  
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const salt = crypto.randomBytes(SALT_LENGTH);
  
  // Derive a unique key for this encryption using the salt
  const derivedKey = crypto.scryptSync(key, salt, 32);
  
  const cipher = crypto.createCipheriv(ALGORITHM, derivedKey, iv);
  
  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  const authTag = cipher.getAuthTag();
  
  // Combine: salt + iv + authTag + encrypted data
  const combined = Buffer.concat([
    salt,
    iv,
    authTag,
    Buffer.from(encrypted, 'hex')
  ]);
  
  return combined.toString('base64');
}

/**
 * Decrypt an encrypted string value
 * Expects base64 encoded string containing: salt + iv + authTag + encrypted data
 */
export function decrypt(encryptedData: string): string {
  if (!encryptedData) return '';
  
  try {
    const key = getEncryptionKey();
    const combined = Buffer.from(encryptedData, 'base64');
    
    // Extract components
    const salt = combined.subarray(0, SALT_LENGTH);
    const iv = combined.subarray(SALT_LENGTH, SALT_LENGTH + IV_LENGTH);
    const authTag = combined.subarray(SALT_LENGTH + IV_LENGTH, SALT_LENGTH + IV_LENGTH + AUTH_TAG_LENGTH);
    const encrypted = combined.subarray(SALT_LENGTH + IV_LENGTH + AUTH_TAG_LENGTH);
    
    // Derive the same key using the salt
    const derivedKey = crypto.scryptSync(key, salt, 32);
    
    const decipher = crypto.createDecipheriv(ALGORITHM, derivedKey, iv);
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encrypted.toString('hex'), 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  } catch (error) {
    console.error('Decryption failed:', error);
    return '';
  }
}

/**
 * Mask sensitive data for display (show last 4 characters)
 */
export function maskSecret(value: string | null | undefined): string {
  if (!value) return '';
  if (value.length <= 4) return '****';
  return '*'.repeat(value.length - 4) + value.slice(-4);
}

/**
 * Check if a value appears to be encrypted (base64 encoded with expected length)
 */
export function isEncrypted(value: string | null | undefined): boolean {
  if (!value) return false;
  try {
    const decoded = Buffer.from(value, 'base64');
    // Minimum length: salt (32) + iv (16) + authTag (16) + at least 1 byte of data
    return decoded.length >= SALT_LENGTH + IV_LENGTH + AUTH_TAG_LENGTH + 1;
  } catch {
    return false;
  }
}

/**
 * Generate a secure random encryption key (for initial setup)
 * Returns hex-encoded 256-bit key
 */
export function generateEncryptionKey(): string {
  return crypto.randomBytes(32).toString('hex');
}
