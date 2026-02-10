/**
 * Debug Facebook Token and API Call
 * 
 * Run with: npx ts-node --esm scripts/debug-facebook-token.ts
 */

import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';

const prisma = new PrismaClient();

const ALGORITHM = 'aes-256-cbc';
const _IV_LENGTH = 16; // Used for documentation, algorithm uses 16-byte IV

function decrypt(encryptedText: string): string {
  const key = process.env.FACEBOOK_ENCRYPTION_KEY;
  
  if (!key || key.length !== 64) {
    throw new Error(`Invalid encryption key length: ${key?.length || 0}`);
  }
  
  const keyBuffer = Buffer.from(key, 'hex');
  const [ivHex, dataHex] = encryptedText.split(':');
  
  if (!ivHex || !dataHex) {
    throw new Error('Invalid encrypted format');
  }
  
  const iv = Buffer.from(ivHex, 'hex');
  const encrypted = Buffer.from(dataHex, 'hex');
  
  const decipher = crypto.createDecipheriv(ALGORITHM, keyBuffer, iv);
  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]);
  
  return decrypted.toString('utf8');
}

async function main() {
  console.log('=== Facebook Token Debug ===\n');
  
  // Get integration
  const integration = await prisma.facebookIntegration.findFirst({
    where: { isActive: true },
  });
  
  if (!integration) {
    console.log('❌ No active Facebook integration found');
    return;
  }
  
  console.log('Integration ID:', integration.id);
  console.log('Store ID:', integration.storeId);
  console.log('Page ID:', integration.pageId);
  console.log('Catalog ID:', integration.catalogId);
  console.log('Is Active:', integration.isActive);
  console.log('');
  
  // Check encrypted token
  console.log('Encrypted token length:', integration.accessToken.length);
  console.log('Encrypted token format:', integration.accessToken.includes(':') ? 'iv:data ✓' : 'INVALID');
  console.log('');
  
  // Try to decrypt
  try {
    const decrypted = decrypt(integration.accessToken);
    console.log('✅ Decryption successful');
    console.log('Decrypted token length:', decrypted.length);
    console.log('Token preview:', decrypted.substring(0, 20) + '...' + decrypted.substring(decrypted.length - 10));
    console.log('Token starts with EAAB:', decrypted.startsWith('EAAB'));
    console.log('');
    
    // Test API call
    console.log('=== Testing Graph API ===\n');
    
    const catalogId = integration.catalogId;
    const url = `https://graph.facebook.com/v21.0/${catalogId}?access_token=${decrypted}&fields=id,name,product_count`;
    
    console.log('Testing catalog info endpoint...');
    console.log('URL (masked):', `https://graph.facebook.com/v21.0/${catalogId}?access_token=***&fields=id,name,product_count`);
    
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.error) {
      console.log('❌ API Error:', JSON.stringify(data.error, null, 2));
    } else {
      console.log('✅ API Success:', JSON.stringify(data, null, 2));
    }
    
  } catch (error) {
    console.log('❌ Decryption failed:', error instanceof Error ? error.message : error);
  }
  
  await prisma.$disconnect();
}

main().catch(console.error);
