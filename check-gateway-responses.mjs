/**
 * Check Payment Gateway Responses
 * See if payments actually went through SSLCommerz
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🔍 Checking Payment Gateway Responses\n');
  console.log('='.repeat(80));
  
  const payments = await prisma.$queryRaw`
    SELECT 
      id,
      "gatewayTransactionId",
      gateway,
      status,
      amount,
      "gatewayResponse",
      "createdAt"
    FROM sub_payments
    ORDER BY "createdAt" DESC
    LIMIT 5
  `;

  payments.forEach((p, i) => {
    console.log(`\n${i + 1}. Payment ID: ${p.id}`);
    console.log(`   Gateway: ${p.gateway}`);
    console.log(`   Transaction ID: ${p.gatewayTransactionId || 'N/A'}`);
    console.log(`   Status: ${p.status}`);
    console.log(`   Amount: ${p.amount} BDT`);
    console.log(`   Created: ${p.createdAt.toISOString()}`);
    
    if (p.gatewayResponse) {
      try {
        const response = JSON.parse(p.gatewayResponse);
        console.log(`   \n   Gateway Response:`);
        console.log(`   ${JSON.stringify(response, null, 2).split('\n').join('\n   ')}`);
      } catch (e) {
        console.log(`   Gateway Response (raw): ${p.gatewayResponse.substring(0, 200)}...`);
      }
    } else {
      console.log(`   ⚠️  NO GATEWAY RESPONSE - Payment may not have gone through SSLCommerz!`);
    }
  });

  console.log('\n' + '='.repeat(80));
  
  const withResponse = payments.filter(p => p.gatewayResponse && p.gatewayResponse.trim().length > 0);
  const withoutResponse = payments.filter(p => !p.gatewayResponse || p.gatewayResponse.trim().length === 0);
  
  console.log(`\n📊 Summary:`);
  console.log(`   Payments with gateway response: ${withResponse.length}`);
  console.log(`   Payments without gateway response: ${withoutResponse.length}`);
  
  if (withoutResponse.length > 0) {
    console.log(`\n⚠️  ${withoutResponse.length} payments have NO gateway response!`);
    console.log(`   This means they were marked as SUCCESS without actually going through SSLCommerz.`);
    console.log(`   This could be:`);
    console.log(`   1. Manual approval (test mode)`);
    console.log(`   2. Webhook handler auto-approving payments`);
    console.log(`   3. Development bypass code`);
  }

  await prisma.$disconnect();
}

main().catch((error) => {
  console.error('❌ Error:', error);
  process.exit(1);
});
