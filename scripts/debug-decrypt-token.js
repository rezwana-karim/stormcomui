/**
 * Debug: Decrypt and inspect the stored Facebook access token
 */
const crypto = require('crypto');
const { PrismaClient } = require('@prisma/client');
require('dotenv').config({ path: '.env.local' });

const ALGORITHM = 'aes-256-cbc';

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
  const prisma = new PrismaClient();
  
  try {
    const integration = await prisma.facebookIntegration.findFirst();
    
    console.log('=== Debug: Stored Access Token ===\n');
    console.log('Encrypted token (first 80 chars):', integration.accessToken?.substring(0, 80) + '...');
    console.log('Token length:', integration.accessToken?.length);
    
    // Try to decrypt
    console.log('\n--- Decrypting ---');
    const decrypted = decrypt(integration.accessToken);
    console.log('Decrypted token length:', decrypted.length);
    console.log('Decrypted token starts with:', decrypted.substring(0, 20));
    console.log('Decrypted token ends with:', decrypted.substring(decrypted.length - 20));
    
    // Compare with .env System User Token
    const envToken = process.env.FACEBOOK_SYSTEM_USER_TOKEN;
    console.log('\n--- Comparison with .env.local ---');
    console.log('Env token length:', envToken?.length);
    console.log('Env token starts with:', envToken?.substring(0, 20));
    console.log('TOKENS MATCH:', decrypted === envToken ? 'YES ✓' : 'NO ✗');
    
    if (decrypted !== envToken) {
      console.log('\n!!! MISMATCH DETECTED !!!');
      console.log('Stored token is DIFFERENT from .env.local FACEBOOK_SYSTEM_USER_TOKEN');
    }
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
