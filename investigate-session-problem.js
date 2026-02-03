/**
 * Investigate Session Cart Problem
 * Examines the problematic cart to understand why it has no email
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function investigateSessionProblem() {
  console.log('🔍 Investigating session cart problem...\n');

  try {
    // Get the problematic cart
    const cart = await prisma.cart.findUnique({
      where: { id: 'cml59dx2e0005kakkoxc4xryj' },
      include: {
        items: true,
        events: true,
        recoveryMessages: true
      }
    });

    if (!cart) {
      console.log('❌ Cart not found');
      return;
    }

    console.log('🛒 Cart Details:');
    console.log('─'.repeat(50));
    console.log(`ID: ${cart.id}`);
    console.log(`Status: ${cart.status}`);
    console.log(`Store ID: ${cart.storeId}`);
    console.log(`User ID: ${cart.userId || 'NOT SET'}`);
    console.log(`Session ID: ${cart.sessionId}`);
    console.log(`Email: ${cart.email || 'NOT SET'}`);
    console.log(`Phone: ${cart.phone || 'NOT SET'}`);
    console.log(`Total Value: $${cart.totalValue}`);
    console.log(`Created: ${cart.createdAt.toISOString()}`);
    console.log(`Checkout Initiated: ${cart.checkoutInitiatedAt?.toISOString() || 'NEVER'}`);
    console.log(`Abandoned: ${cart.abandonedAt?.toISOString() || 'NEVER'}`);
    console.log(`Items: ${cart.items.length}`);
    console.log(`Recovery Messages: ${cart.recoveryMessages.length}`);

    console.log('\n📦 Cart Items:');
    cart.items.forEach((item, index) => {
      console.log(`  ${index + 1}. ${item.productName} - $${item.price} x ${item.quantity}`);
    });

    // If the cart has a userId, let's see if we can find the user
    if (cart.userId) {
      console.log('\n👤 Looking up user information...');
      
      const user = await prisma.user.findUnique({
        where: { id: cart.userId },
        select: {
          id: true,
          email: true,
          name: true,
          accountStatus: true
        }
      });

      if (user) {
        console.log(`User found: ${user.name} (${user.email})`);
        console.log(`Account Status: ${user.accountStatus}`);
        
        // If user has email but cart doesn't, this indicates a sync problem
        if (user.email && !cart.email) {
          console.log('\n⚠️  PROBLEM IDENTIFIED:');
          console.log('   User has email but cart does not!');
          console.log('   This suggests cart email was not synced during checkout.');
          
          // Let's fix this cart by updating it with the user's email
          console.log('\n🔧 Fixing cart by adding user email...');
          
          const updated = await prisma.cart.update({
            where: { id: cart.id },
            data: { 
              email: user.email,
              updatedAt: new Date()
            }
          });
          
          console.log(`✅ Updated cart with email: ${updated.email}`);
          
          // Now this cart should be eligible for recovery
          console.log('✅ Cart is now eligible for recovery messages!');
        }
      } else {
        console.log('❌ User not found in database');
      }
    } else {
      console.log('\n❌ Cart has no associated user ID');
      console.log('   This is likely a guest cart that never collected email');
      console.log('   Guest carts need email collection during checkout to enable recovery');
    }

    // Check if there are more carts with similar issues
    console.log('\n🔍 Checking for other carts with similar issues...');
    
    const cartsWithUserButNoEmail = await prisma.cart.count({
      where: {
        userId: { not: null },
        email: null,
        status: { in: ['ACTIVE', 'CHECKOUT_INITIATED', 'ABANDONED'] }
      }
    });
    
    const cartsWithoutUserOrEmail = await prisma.cart.count({
      where: {
        userId: null,
        email: null,
        status: { in: ['ACTIVE', 'CHECKOUT_INITIATED', 'ABANDONED'] }
      }
    });
    
    console.log(`Carts with user but no email: ${cartsWithUserButNoEmail}`);
    console.log(`Carts without user or email: ${cartsWithoutUserOrEmail}`);
    
    if (cartsWithUserButNoEmail > 0) {
      console.log('\n⚠️  Found more carts that need email sync!');
      
      // Let's fix all carts that have a user but no email
      console.log('🔧 Fixing all carts with users but missing emails...');
      
      const cartsToFix = await prisma.cart.findMany({
        where: {
          userId: { not: null },
          email: null,
          status: { in: ['ACTIVE', 'CHECKOUT_INITIATED', 'ABANDONED'] }
        },
        include: {
          user: {
            select: { email: true }
          }
        }
      });
      
      let fixed = 0;
      for (const cartToFix of cartsToFix) {
        if (cartToFix.user?.email) {
          await prisma.cart.update({
            where: { id: cartToFix.id },
            data: { 
              email: cartToFix.user.email,
              updatedAt: new Date()
            }
          });
          fixed++;
        }
      }
      
      console.log(`✅ Fixed ${fixed} carts by syncing user emails`);
    }

    console.log('\n✅ Investigation complete!');

  } catch (error) {
    console.error('❌ Error during investigation:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the investigation
investigateSessionProblem().catch(console.error);