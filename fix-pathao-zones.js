// Fix Pathao zone IDs in orders that have incorrect zone ID (47)
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  // Get all orders with Pathao data that has zone_id 47 (incorrect)
  const orders = await prisma.order.findMany({
    where: { storeId: 'cmjean8jl000ekab02lco3fjx' },
    select: {
      id: true,
      orderNumber: true,
      shippingAddress: true,
    },
  });
  
  let updated = 0;
  
  for (const order of orders) {
    try {
      const addr = JSON.parse(order.shippingAddress || '{}');
      
      // Only update orders that have zone_id 47 (which is incorrect)
      if (addr.pathao_zone_id === 47) {
        // Update to Mohammadpur (zone_id: 50) which is a valid Dhaka zone
        addr.pathao_zone_id = 50;
        
        await prisma.order.update({
          where: { id: order.id },
          data: {
            shippingAddress: JSON.stringify(addr),
            pathaoZoneId: 50, // Also update the DB field
          },
        });
        
        console.log(`Fixed ${order.orderNumber}: zone 47 -> 50 (Mohammadpur)`);
        updated++;
      }
    } catch (e) {
      console.log(`Error processing ${order.orderNumber}:`, e.message);
    }
  }
  
  console.log(`\nTotal orders updated: ${updated}`);
  
  await prisma.$disconnect();
}

main().catch(console.error);
