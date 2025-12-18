import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const stores = await prisma.store.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      subdomain: true,
      customDomain: true,
    }
  });
  
  console.log('Available stores:');
  console.log('================');
  stores.forEach(store => {
    console.log(`Name: ${store.name}`);
    console.log(`Slug: ${store.slug}`);
    console.log(`Subdomain: ${store.subdomain || 'N/A'}`);
    console.log(`Custom Domain: ${store.customDomain || 'N/A'}`);
    console.log(`URL: http://localhost:3000/store/${store.slug}`);
    console.log('---');
  });
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
