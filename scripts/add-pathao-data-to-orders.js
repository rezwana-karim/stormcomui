/**
 * Add Pathao location data to existing orders for testing
 * This script updates order shipping addresses with sample Pathao zone IDs
 */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Sample Pathao location data (Dhaka, Bangladesh)
const SAMPLE_PATHAO_DATA = {
  pathao_city_id: 1,        // Dhaka
  pathao_zone_id: 47,       // Mohammadpur
  pathao_area_id: 231,      // Shyamoli
};

async function addPathaoDataToOrders() {
  try {
    console.log('🔍 Finding orders without Pathao location data...\n');

    // Find orders that need Pathao data
    const orders = await prisma.order.findMany({
      where: {
        storeId: 'cmjean8jl000ekab02lco3fjx', // Demo Store
        pathaoConsignmentId: null,
        status: { in: ['PENDING', 'PROCESSING', 'PAID'] }
      },
      select: {
        id: true,
        orderNumber: true,
        customerName: true,
        shippingAddress: true,
      },
      take: 10, // Process first 10 orders
    });

    if (orders.length === 0) {
      console.log('✅ No orders found that need Pathao data');
      return;
    }

    console.log(`📦 Found ${orders.length} orders to update:\n`);

    let updatedCount = 0;
    let skippedCount = 0;

    for (const order of orders) {
      try {
        // Parse existing shipping address
        let address;
        try {
          address = typeof order.shippingAddress === 'string' 
            ? JSON.parse(order.shippingAddress) 
            : order.shippingAddress;
        } catch {
          console.log(`⚠️  Skipped ${order.orderNumber} - Invalid address format`);
          skippedCount++;
          continue;
        }

        // Check if already has Pathao data
        if (address.pathao_city_id || address.pathao_zone_id || address.pathao_area_id) {
          console.log(`⏭️  Skipped ${order.orderNumber} - Already has Pathao data`);
          skippedCount++;
          continue;
        }

        // Add Pathao location data
        const updatedAddress = {
          ...address,
          ...SAMPLE_PATHAO_DATA,
          // Add phone if missing (required by Pathao)
          phone: address.phone || '01712345678',
        };

        // Update order
        await prisma.order.update({
          where: { id: order.id },
          data: {
            shippingAddress: JSON.stringify(updatedAddress),
          },
        });

        console.log(`✅ Updated ${order.orderNumber} - Added Pathao location: Dhaka > Mohammadpur > Shyamoli`);
        updatedCount++;

      } catch (error) {
        console.error(`❌ Error updating ${order.orderNumber}:`, error.message);
        skippedCount++;
      }
    }

    console.log(`\n📊 Summary:`);
    console.log(`   ✅ Updated: ${updatedCount}`);
    console.log(`   ⏭️  Skipped: ${skippedCount}`);
    console.log(`   📦 Total: ${orders.length}`);

    if (updatedCount > 0) {
      console.log(`\n✨ Success! You can now create Pathao shipments for these orders.`);
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the script
addPathaoDataToOrders()
  .then(() => {
    console.log('\n✅ Script completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Script failed:', error);
    process.exit(1);
  });
