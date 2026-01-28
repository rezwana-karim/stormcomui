import prisma from '../src/lib/prisma';

async function fixStoreConfig() {
  const store = await prisma.store.findUnique({
    where: { slug: 'demo-store' },
    select: { id: true, storefrontConfig: true }
  });
  
  if (store && store.storefrontConfig) {
    // Parse if string
    let config: Record<string, unknown>;
    if (typeof store.storefrontConfig === 'string') {
      config = JSON.parse(store.storefrontConfig);
    } else {
      config = store.storefrontConfig as Record<string, unknown>;
    }
    
    const hero = config.hero as Record<string, unknown> | undefined;
    console.log('Current hero backgroundImage:', hero?.backgroundImage);
    
    if (hero && typeof hero.backgroundImage === 'string' && hero.backgroundImage.startsWith('/templates/')) {
      hero.backgroundImage = 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=1920&h=1080&fit=crop';
      
      // Stringify config back to string
      await prisma.store.update({
        where: { id: store.id },
        data: { storefrontConfig: JSON.stringify(config) }
      });
      console.log('✅ Fixed hero backgroundImage URL for demo-store');
      console.log('New hero backgroundImage:', hero.backgroundImage);
    } else {
      console.log('ℹ️ Hero image already fixed or different config');
    }
  } else {
    console.log('❌ Store not found or no config');
  }
}

fixStoreConfig()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
