// Test script to trace product update API error by calling the API directly
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function testUpdate() {
  const productId = 'cml19hls1006xkai4pp9q4a6n';
  const storeId = 'cmktft3xt000eka5kmwib7hkc';

  // Get current product state
  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: {
      variants: true,
    },
  });

  // Simulate exactly what the form sends
  const formData = {
    storeId,
    name: product.name,
    slug: product.slug,
    description: product.description,
    sku: product.sku,
    price: product.price,
    compareAtPrice: product.compareAtPrice,
    costPrice: product.costPrice,
    inventoryQty: product.inventoryQty,
    status: product.status,
    images: product.images ? JSON.parse(product.images) : [],
    variants: product.variants.map(v => ({
      id: v.id,
      name: v.name,
      sku: v.sku,
      price: v.price,
      inventoryQty: v.inventoryQty,
      options: JSON.stringify({ variant: v.name }),
    })),
  };

  console.log('--- Sending to API ---');
  console.log(JSON.stringify(formData, null, 2));

  // Call the API endpoint
  try {
    const response = await fetch(`http://localhost:3000/api/products/${productId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
    });

    const result = await response.json();
    console.log('\n--- API Response ---');
    console.log('Status:', response.status);
    console.log('Response:', JSON.stringify(result, null, 2));
    
    if (!response.ok) {
      console.error('API ERROR:', result.error || result.message);
    }
  } catch (error) {
    console.error('FETCH ERROR:', error.message);
  }

  await prisma.$disconnect();
}

testUpdate();
