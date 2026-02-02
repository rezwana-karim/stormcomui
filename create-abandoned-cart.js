const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function createAbandonedCart() {
  try {
    // Get the store ID
    const store = await prisma.store.findFirst({ where: { slug: 'demo-store' }});
    if (!store) {
      console.log('Store not found');
      return;
    }
    console.log('Store:', store.id);
    
    // Get a product
    const product = await prisma.product.findFirst({ 
      where: { storeId: store.id, status: 'ACTIVE' }
    });
    if (!product) {
      console.log('Product not found');
      return;
    }
    console.log('Product:', product.id, product.name, 'Price:', product.price);
    
    // Create abandoned cart with items
    const cart = await prisma.cart.create({
      data: {
        storeId: store.id,
        sessionId: 'test-session-' + Date.now(),
        email: 'testcustomer@example.com',
        status: 'ACTIVE',
        currency: 'USD',
        totalValue: 35 * 2,  // Fixed price for test
        items: {
          create: {
            storeId: store.id,
            productId: product.id,
            productName: product.name,
            sku: product.sku || 'SKU-001',
            quantity: 2,
            price: 35,  // Fixed price for test
            subtotal: 35 * 2,
          }
        }
      },
      include: { items: true }
    });
    
    console.log('Cart created:', cart.id);
    console.log('Total Value:', cart.totalValue);
    console.log('Items:', cart.items.length);
    
    // Mark as abandoned (updatedAt older than threshold)
    const updatedCart = await prisma.cart.update({
      where: { id: cart.id },
      data: {
        updatedAt: new Date(Date.now() - 60 * 60 * 1000) // 1 hour ago
      }
    });
    
    console.log('Cart marked as abandoned (updatedAt:', updatedCart.updatedAt.toISOString(), ')');
    
    // Also create an abandoned cart event to track it
    const event = await prisma.abandonedCartEvent.create({
      data: {
        cartId: cart.id,
        eventType: 'abandoned',
      }
    });
    
    console.log('Abandoned event created:', event.id, 'Status:', event.status);
    console.log('SUCCESS: Abandoned cart created!');
    
  } catch (error) {
    console.error('Error:', error.message);
    console.error(error.stack);
  } finally {
    await prisma.$disconnect();
  }
}

createAbandonedCart();
