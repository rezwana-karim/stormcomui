const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fixSessionConstraints() {
  try {
    console.log('\n=== FIXING SESSION CONSTRAINTS FOR ABANDONED CARTS ===\n');
    
    // Find sessions with multiple CHECKOUT_INITIATED or ABANDONED carts
    const problemSessions = await prisma.cart.groupBy({
      by: ['sessionId'],
      where: {
        status: { in: ['ABANDONED', 'CHECKOUT_INITIATED'] }
      },
      having: {
        sessionId: { _count: { gt: 1 } }
      },
      _count: { status: true }
    });
    
    console.log(`Found ${problemSessions.length} sessions with duplicate carts\n`);
    
    for (const session of problemSessions) {
      const sessionId = session.sessionId;
      console.log(`\n--- Processing session: ${sessionId} ---`);
      
      // Get all carts for this session
      const carts = await prisma.cart.findMany({
        where: {
          sessionId,
          status: { in: ['ABANDONED', 'CHECKOUT_INITIATED'] }
        },
        orderBy: [
          { totalValue: 'desc' },  // Keep the most valuable cart
          { createdAt: 'desc' }    // Or the newest one
        ]
      });
      
      console.log(`  Found ${carts.length} carts for this session`);
      
      if (carts.length > 1) {
        // Keep the first cart (most valuable/newest), convert others
        const keepCart = carts[0];
        const convertCarts = carts.slice(1);
        
        console.log(`  ✅ Keeping cart ${keepCart.id} ($${keepCart.totalValue.toFixed(2)})`);
        
        for (const cart of convertCarts) {
          console.log(`  🔄 Converting cart ${cart.id} ($${cart.totalValue.toFixed(2)}) to CONVERTED`);
          
          await prisma.cart.update({
            where: { id: cart.id },
            data: {
              status: 'CONVERTED',
              convertedAt: new Date()
            }
          });
        }
      }
    }
    
    // Now try to mark the carts that should be abandoned
    console.log('\n=== MARKING OVERDUE CARTS AS ABANDONED ===\n');
    
    const elevenMinutesAgo = new Date(Date.now() - 11 * 60 * 1000);
    
    const overdueCarts = await prisma.cart.findMany({
      where: {
        status: 'CHECKOUT_INITIATED',
        checkoutInitiatedAt: { lte: elevenMinutesAgo }
      },
      select: {
        id: true,
        sessionId: true,
        totalValue: true,
        checkoutInitiatedAt: true
      }
    });
    
    console.log(`Found ${overdueCarts.length} overdue carts to mark as abandoned`);
    
    for (const cart of overdueCarts) {
      const minutesAgo = Math.floor((Date.now() - new Date(cart.checkoutInitiatedAt).getTime()) / (1000 * 60));
      console.log(`  📦 Cart ${cart.id} - $${cart.totalValue.toFixed(2)} - ${minutesAgo} mins ago`);
      
      try {
        await prisma.cart.update({
          where: { id: cart.id },
          data: {
            status: 'ABANDONED',
            abandonedAt: new Date()
          }
        });
        console.log(`  ✅ Marked as ABANDONED`);
      } catch (error) {
        if (error.code === 'P2002') {
          console.log(`  ⚠️  Constraint conflict - converting duplicate to CONVERTED first`);
          
          // Find and convert the duplicate
          const duplicate = await prisma.cart.findFirst({
            where: {
              sessionId: cart.sessionId,
              status: 'ABANDONED'
            }
          });
          
          if (duplicate) {
            await prisma.cart.update({
              where: { id: duplicate.id },
              data: {
                status: 'CONVERTED',
                convertedAt: new Date()
              }
            });
            
            // Now try again
            await prisma.cart.update({
              where: { id: cart.id },
              data: {
                status: 'ABANDONED',
                abandonedAt: new Date()
              }
            });
            console.log(`  ✅ Fixed and marked as ABANDONED`);
          }
        } else {
          console.log(`  ❌ Error: ${error.message}`);
        }
      }
    }
    
    console.log('\n✅ Session constraint fixing complete!');
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

fixSessionConstraints();