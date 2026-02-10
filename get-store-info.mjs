import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function getStores() {
  try {
    // Get all stores
    const stores = await prisma.store.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        organization: {
          select: {
            name: true,
            memberships: {
              select: {
                user: {
                  select: { email: true, name: true }
                },
                role: true
              }
            }
          }
        }
      }
    });
    
    console.log('=== STORES IN DATABASE ===\n');
    for (const store of stores) {
      console.log(`Store: ${store.name}`);
      console.log(`  ID: ${store.id}`);
      console.log(`  Slug: ${store.slug}`);
      console.log(`  Organization: ${store.organization.name}`);
      console.log(`  Members:`);
      for (const member of store.organization.memberships) {
        console.log(`    - ${member.user.email} (${member.role})`);
      }
      console.log('');
    }
    
    console.log(`Total stores: ${stores.length}`);
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

getStores();
