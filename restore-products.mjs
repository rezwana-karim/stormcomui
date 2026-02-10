import { PrismaClient, ProductStatus, InventoryStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function restoreProducts() {
  try {
    console.log('🔄 Restoring products...\n');
    
    // Get existing store
    const store = await prisma.store.findFirst({
      where: { slug: 'demo-store' },
    });
    
    if (!store) {
      console.error('❌ Demo Store not found');
      return;
    }
    
    // Get categories
    const categories = await prisma.category.findMany({
      where: { storeId: store.id },
    });
    
    if (categories.length === 0) {
      console.log('⚠️  No categories found. Running full seed instead...');
      console.log('Run: npm run prisma:seed');
      return;
    }
    
    // Check existing products (to avoid duplicates)
    const existingSkus = await prisma.product.findMany({
      select: { sku: true },
    });
    const skuSet = new Set(existingSkus.map(p => p.sku));
    
    console.log(`Found ${existingSkus.length} existing products\n`);
    
    // Product data to restore
    const productsToRestore = [
      {
        name: "iPhone 15 Pro",
        slug: "iphone-15-pro",
        sku: "AAPL-IPH15P-001",
        price: 999.99,
        description: "Latest flagship iPhone with advanced features",
        variants: [
          { name: "Natural Titanium 128GB", sku: "AAPL-IPH15P-NT-128", price: 999.99 },
          { name: "Blue Titanium 256GB", sku: "AAPL-IPH15P-BT-256", price: 1099.99 },
        ],
      },
      {
        name: "Smart Watch Ultra",
        slug: "smart-watch-ultra",
        sku: "WATCH-ULT-001",
        price: 449.99,
        description: "Advanced smartwatch with fitness tracking",
        variants: [
          { name: "Black Steel", sku: "WATCH-ULT-BK", price: 449.99 },
        ],
      },
      {
        name: "Phone Case Pro",
        slug: "phone-case-pro",
        sku: "CASE-PRO-001",
        price: 25.0,
        description: "Protective case for smartphones",
        variants: [
          { name: "iPhone Black", sku: "CASE-PRO-IPH-BK", price: 25.0 },
          { name: "Samsung Blue", sku: "CASE-PRO-SAM-BL", price: 25.0 },
        ],
      },
      {
        name: "Travel Backpack",
        slug: "travel-backpack",
        sku: "BAG-TRAVEL-001",
        price: 89.99,
        description: "Spacious travel backpack with laptop compartment",
        variants: [
          { name: "Gray", sku: "BAG-TRAVEL-GR", price: 89.99 },
        ],
      },
      {
        name: "Smart LED Lamp",
        slug: "smart-led-lamp",
        sku: "LAMP-SMART-001",
        price: 49.99,
        description: "WiFi-enabled smart lamp with RGB colors",
        variants: [
          { name: "White", sku: "LAMP-SMART-WH", price: 49.99 },
        ],
      },
      {
        name: "USB Charging Hub",
        slug: "usb-charging-hub",
        sku: "HUB-USB-001",
        price: 34.99,
        description: "Multi-port USB charging hub",
        variants: [
          { name: "Standard", sku: "HUB-USB-STD", price: 34.99 },
        ],
      },
      {
        name: "Yoga Mat Pro",
        slug: "yoga-mat-pro",
        sku: "YOGA-MAT-001",
        price: 59.99,
        description: "Premium non-slip yoga mat",
        variants: [
          { name: "Purple 6mm", sku: "YOGA-MAT-PUR", price: 59.99 },
        ],
      },
    ];
    
    let restored = 0;
    let skipped = 0;
    
    for (const productData of productsToRestore) {
      if (skuSet.has(productData.sku)) {
        console.log(`⏭️  Skipping ${productData.name} (already exists)`);
        skipped++;
        continue;
      }
      
      const product = await prisma.product.create({
        data: {
          storeId: store.id,
          categoryId: categories[0]?.id,
          name: productData.name,
          slug: productData.slug,
          description: productData.description,
          shortDescription: productData.description?.substring(0, 50),
          price: productData.price,
          costPrice: productData.price * 0.5,
          sku: productData.sku,
          trackInventory: true,
          inventoryQty: Math.floor(Math.random() * 150) + 50,
          lowStockThreshold: 10,
          inventoryStatus: InventoryStatus.IN_STOCK,
          images: JSON.stringify(["/placeholder.svg"]),
          status: ProductStatus.ACTIVE,
          publishedAt: new Date(),
          isFeatured: false,
          courierPriceInsideDhaka: 60,
          courierPriceOutsideDhaka: 120,
        },
      });
      
      // Create variants
      for (const variant of productData.variants) {
        await prisma.productVariant.create({
          data: {
            productId: product.id,
            name: variant.name,
            sku: variant.sku,
            price: variant.price,
            inventoryQty: Math.floor(Math.random() * 100) + 20,
            lowStockThreshold: 5,
            isDefault: productData.variants.indexOf(variant) === 0,
            options: JSON.stringify({ variant: variant.name }),
          },
        });
      }
      
      console.log(`✅ Restored ${productData.name}`);
      restored++;
    }
    
    const totalNow = await prisma.product.count();
    
    console.log('\n📊 Summary:');
    console.log(`- Restored: ${restored} products`);
    console.log(`- Skipped (duplicates): ${skipped} products`);
    console.log(`- Total products now: ${totalNow}`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

restoreProducts();
