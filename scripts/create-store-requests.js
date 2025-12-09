const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('📝 Creating test store requests...\n');

  // Get some users to create requests for
  const users = await prisma.user.findMany({
    where: { email: { in: ['owner@example.com', 'admin@example.com', 'member@example.com'] } },
    take: 3,
  });

  if (users.length === 0) {
    console.log('❌ No test users found. Please seed the database first.');
    process.exit(1);
  }

  // Create store requests
  const requests = [
    {
      userId: users[0]?.id,
      storeName: 'Tech Gadgets Store',
      storeSlug: 'tech-gadgets',
      storeDescription: 'Premium electronics and gadgets',
      businessName: 'Tech Innovations Inc',
      businessCategory: 'Electronics',
      businessAddress: '123 Tech Street, San Francisco, CA',
      businessPhone: '415-555-0123',
      businessEmail: 'tech@example.com',
      status: 'PENDING',
    },
    {
      userId: users[1]?.id,
      storeName: 'Fashion Hub',
      storeSlug: 'fashion-hub',
      storeDescription: 'Latest fashion trends and accessories',
      businessName: 'Fashion Express Ltd',
      businessCategory: 'Fashion',
      businessAddress: '456 Style Ave, New York, NY',
      businessPhone: '212-555-0456',
      businessEmail: 'fashion@example.com',
      status: 'PENDING',
    },
    {
      userId: users[2]?.id,
      storeName: 'Home Essentials',
      storeSlug: 'home-essentials',
      storeDescription: 'Quality home and kitchen products',
      businessName: 'Home Living Co',
      businessCategory: 'Home & Garden',
      businessAddress: '789 Home Road, Austin, TX',
      businessPhone: '512-555-0789',
      businessEmail: 'home@example.com',
      status: 'PENDING',
    },
  ];

  for (const req of requests) {
    const created = await prisma.storeRequest.create({
      data: req,
    });
    console.log(`✓ Created request: "${created.storeName}" (${created.status})`);
  }

  console.log('\n✅ Store requests created successfully!\n');
  console.log('📊 Summary:');
  console.log('   - 3 pending store requests');
  console.log('   - Ready for admin review at: /admin/stores/requests\n');

  process.exit(0);
}

main().catch(e => {
  console.error('❌ Error:', e.message);
  process.exit(1);
});
