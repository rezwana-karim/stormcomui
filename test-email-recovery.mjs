import { PrismaClient } from '@prisma/client';
import { emailRecoveryService } from './src/lib/services/cart/index.js';

const prisma = new PrismaClient();

async function testEmailRecovery() {
  // Get an abandoned cart with email
  const cart = await prisma.cart.findFirst({
    where: {
      status: 'ABANDONED',
      email: { not: null },
    },
    include: { items: true },
  });

  if (!cart) {
    console.log('No abandoned cart found with email');
    await prisma.$disconnect();
    return;
  }

  console.log('Cart found:', {
    id: cart.id,
    email: cart.email,
    status: cart.status,
    itemCount: cart.items.length,
    storeId: cart.storeId,
  });

  // Try to send recovery email directly
  try {
    const result = await emailRecoveryService.sendRecoveryEmail(cart, 1);
    console.log('Email recovery result:', JSON.stringify(result, null, 2));
  } catch (error) {
    console.error('Error sending:', error);
  }

  await prisma.$disconnect();
}

testEmailRecovery().catch(console.error);
