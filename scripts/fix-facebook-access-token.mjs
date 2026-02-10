/**
 * Fix Facebook Integration Access Token
 * 
 * This script updates facebook_integrations records with the properly
 * encrypted System User Token from environment variables.
 * 
 * Run with: node scripts/fix-facebook-access-token.mjs
 */

import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load .env.local
dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

const prisma = new PrismaClient();

// Encryption config
const ALGORITHM = 'aes-256-cbc';
const IV_LENGTH = 16;

/**
 * Encrypt a string using AES-256-CBC
 */
function encrypt(text) {
  const key = process.env.FACEBOOK_ENCRYPTION_KEY;
  
  if (!key || key.length !== 64) {
    throw new Error(
      'FACEBOOK_ENCRYPTION_KEY must be 64 hex characters. ' +
      `Current length: ${key?.length || 0}`
    );
  }
  
  const keyBuffer = Buffer.from(key, 'hex');
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, keyBuffer, iv);
  
  const encrypted = Buffer.concat([
    cipher.update(text, 'utf8'),
    cipher.final(),
  ]);
  
  return `${iv.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Decrypt a string to verify encryption works
 */
function decrypt(encryptedText) {
  if (!encryptedText || !encryptedText.includes(':')) {
    throw new Error('Invalid encrypted text format');
  }
  
  const key = process.env.FACEBOOK_ENCRYPTION_KEY;
  const keyBuffer = Buffer.from(key, 'hex');
  
  const [ivHex, encryptedHex] = encryptedText.split(':');
  const iv = Buffer.from(ivHex, 'hex');
  const encrypted = Buffer.from(encryptedHex, 'hex');
  
  const decipher = crypto.createDecipheriv(ALGORITHM, keyBuffer, iv);
  
  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]);
  
  return decrypted.toString('utf8');
}

async function main() {
  console.log('=== Facebook Access Token Fix Script ===\n');
  
  // Get System User Token from environment
  const systemUserToken = process.env.FACEBOOK_SYSTEM_USER_TOKEN;
  
  if (!systemUserToken) {
    console.error('Error: FACEBOOK_SYSTEM_USER_TOKEN not found in .env.local');
    process.exit(1);
  }
  
  console.log('✓ System User Token found (length:', systemUserToken.length, ')');
  console.log('  Token starts with:', systemUserToken.substring(0, 20) + '...');
  
  // Encrypt the token
  console.log('\nEncrypting token...');
  const encryptedToken = encrypt(systemUserToken);
  console.log('✓ Token encrypted successfully');
  console.log('  Encrypted length:', encryptedToken.length);
  console.log('  Format check:', encryptedToken.includes(':') ? 'VALID (iv:data)' : 'INVALID');
  
  // Verify decryption works
  console.log('\nVerifying encryption/decryption...');
  const decryptedToken = decrypt(encryptedToken);
  const verificationPassed = decryptedToken === systemUserToken;
  console.log('✓ Decryption verification:', verificationPassed ? 'PASSED' : 'FAILED');
  
  if (!verificationPassed) {
    console.error('Encryption/decryption mismatch! Aborting.');
    process.exit(1);
  }
  
  // Find all facebook integrations
  console.log('\nFetching Facebook integrations from database...');
  const integrations = await prisma.facebookIntegration.findMany({
    select: {
      id: true,
      storeId: true,
      pageId: true,
      accessToken: true,
      isActive: true,
      store: {
        select: {
          name: true,
        },
      },
    },
  });
  
  console.log(`Found ${integrations.length} integration(s):\n`);
  
  for (const integration of integrations) {
    console.log(`  - ID: ${integration.id}`);
    console.log(`    Store: ${integration.store?.name || 'Unknown'} (${integration.storeId})`);
    console.log(`    Page ID: ${integration.pageId || 'Not set'}`);
    console.log(`    Active: ${integration.isActive}`);
    console.log(`    Token format: ${integration.accessToken?.includes(':') ? 'Encrypted (iv:data)' : 'NEEDS UPDATE'}`);
    console.log('');
  }
  
  // Force update ALL integrations with the new token from .env.local
  // This is needed because the stored token may be expired/revoked even if format is correct
  console.log(`\nForce updating ALL ${integrations.length} integration(s) with new encrypted token...\n`);
  
  for (const integration of integrations) {
    console.log(`Updating integration ${integration.id}...`);
    
    await prisma.facebookIntegration.update({
      where: { id: integration.id },
      data: {
        accessToken: encryptedToken,
        // Also update pageId if not set (from env)
        pageId: integration.pageId || process.env.FACEBOOK_PAGE_ID || null,
      },
    });
    
    console.log(`✓ Updated integration ${integration.id}`);
  }
  
  console.log('\n=== All integrations updated successfully ===');
  console.log('\nNext steps:');
  console.log('1. Restart the dev server (npm run dev)');
  console.log('2. Navigate to /dashboard/integrations/facebook');
  console.log('3. Try syncing products again');
  console.log('4. Verify no more "Invalid token" errors in logs');
}

main()
  .catch((error) => {
    console.error('Script failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
