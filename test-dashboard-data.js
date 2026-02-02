const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function testDashboardData() {
  try {
    console.log('\n=== COMPREHENSIVE DASHBOARD TEST ===\n');
    
    // Get Demo Store dynamically
    const store = await prisma.store.findFirst({ where: { slug: 'demo-store' } });
    if (!store) {
      console.error('❌ Demo store not found!');
      return;
    }
    const storeId = store.id;
    console.log(`📦 Testing store: ${store.name} (${storeId})\n`);
    
    // 1. Test database queries (same as dashboard API)
    console.log('🔍 Testing Database Queries...\n');
    
    // Count abandoned carts
    const abandonedCarts = await prisma.cart.count({
      where: {
        storeId,
        status: 'ABANDONED'
      }
    });
    
    // Count recovery messages  
    const recoveryMessages = await prisma.recoveryMessage.count({
      where: {
        storeId,
        status: 'PENDING'
      }
    });
    
    // Get total value of abandoned carts
    const totalValue = await prisma.cart.aggregate({
      where: {
        storeId,
        status: 'ABANDONED'
      },
      _sum: {
        totalValue: true
      }
    });
    
    // Count today's recovered carts  
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const recoveredToday = await prisma.cart.count({
      where: {
        storeId,
        status: 'RECOVERED',
        recoveredAt: { gte: today }
      }
    });
    
    console.log('📊 Dashboard Metrics:');
    console.log(`   Abandoned Carts: ${abandonedCarts}`);
    console.log(`   Recovery Messages Pending: ${recoveryMessages}`); 
    console.log(`   Total Abandoned Value: $${(totalValue._sum.totalValue || 0).toFixed(2)}`);
    console.log(`   Recovered Today: ${recoveredToday}`);
    
    // 2. List the specific abandoned carts
    console.log('\n📦 Individual Abandoned Carts:');
    const carts = await prisma.cart.findMany({
      where: {
        storeId,
        status: 'ABANDONED'
      },
      select: {
        id: true,
        totalValue: true,
        email: true,
        abandonedAt: true,
        checkoutInitiatedAt: true
      },
      orderBy: { abandonedAt: 'desc' }
    });
    
    carts.forEach((cart, i) => {
      const timeAbandoned = cart.abandonedAt 
        ? Math.floor((Date.now() - new Date(cart.abandonedAt).getTime()) / (1000 * 60))
        : 'N/A';
      console.log(`   ${i + 1}. ${cart.id.slice(-8)} - $${cart.totalValue.toFixed(2)} - ${timeAbandoned} mins ago`);
      console.log(`      Email: ${cart.email || 'None'}`);
    });
    
    // 3. Check recovery configuration
    console.log('\n⚙️  Recovery Configuration:');
    const config = await prisma.vendorRecoveryConfig.findFirst({
      where: { storeId },
      select: {
        isEnabled: true,
        abandonmentDelayMinutes: true,
        enableEmail: true,
        enableMessenger: true
      }
    });
    
    if (config) {
      console.log(`   Recovery Enabled: ${config.isEnabled ? '✅' : '❌'}`);
      console.log(`   Abandonment Delay: ${config.abandonmentDelayMinutes} minutes`);
      console.log(`   Email Recovery: ${config.enableEmail ? '✅' : '❌'}`);
      console.log(`   Messenger Recovery: ${config.enableMessenger ? '✅' : '❌'}`);
    } else {
      console.log('   ❌ No recovery configuration found');
    }
    
    // 4. Test Facebook integration status
    console.log('\n📱 Facebook Integration:');
    const fbIntegration = await prisma.facebookIntegration.findFirst({
      where: { storeId },
      select: {
        pageId: true,
        isActive: true,
        accessToken: true
      }
    });
    
    if (fbIntegration) {
      console.log(`   Page Connected: ${fbIntegration.pageId ? '✅' : '❌'}`);
      console.log(`   Integration Active: ${fbIntegration.isActive ? '✅' : '❌'}`);
      console.log(`   Access Token: ${fbIntegration.accessToken ? 'Present' : 'Missing'}`);
    } else {
      console.log('   ❌ No Facebook integration configured');
    }
    
    // 5. Expected dashboard results
    console.log('\n🎯 Expected Dashboard Display:');
    console.log(`   - Active Abandoned Carts: ${abandonedCarts}`);
    console.log(`   - Recovery Rate: ${abandonedCarts > 0 ? ((recoveredToday / abandonedCarts) * 100).toFixed(1) : '0.0'}%`);
    console.log(`   - Revenue Recovered: $${((totalValue._sum.totalValue || 0) * 0.07).toFixed(2)} (estimated 7% recovery)`);
    console.log(`   - Today's Recoveries: ${recoveredToday}`);
    
    console.log('\n✅ Database test complete - Dashboard should show these numbers!');
    console.log(`\n🌐 Dashboard URL: http://localhost:3000/dashboard/stores/${storeId}/recovery`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

testDashboardData();