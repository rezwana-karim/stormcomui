const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function updateToSandbox() {
  try {
    // Find the store with Pathao enabled
    const store = await prisma.store.findFirst({
      where: { pathaoEnabled: true }
    });

    if (!store) {
      console.log('No store with Pathao enabled found');
      return;
    }

    console.log('Current Store Config:');
    console.log(JSON.stringify({
      id: store.id,
      name: store.name,
      pathaoEnabled: store.pathaoEnabled,
      pathaoMode: store.pathaoMode,
      pathaoClientId: store.pathaoClientId ? 'SET' : 'NOT SET',
      pathaoClientSecret: store.pathaoClientSecret ? 'SET' : 'NOT SET',
      pathaoUsername: store.pathaoUsername ? 'SET' : 'NOT SET',
      pathaoPassword: store.pathaoPassword ? 'SET' : 'NOT SET',
      pathaoStoreId: store.pathaoStoreId
    }, null, 2));

    // Update to sandbox credentials
    const updated = await prisma.store.update({
      where: { id: store.id },
      data: {
        pathaoMode: 'sandbox',
        pathaoClientId: '7N1aMJQbWm',
        pathaoClientSecret: 'wRcaibZkUdSNz2EI9ZyuXLlNrnAv0TdPUPXMnD39',
        pathaoUsername: 'test@pathao.com',
        pathaoPassword: 'lovePathao',
        // Keep the store ID for now, we'll get the sandbox store ID later
      }
    });

    console.log('\nUpdated to Sandbox Mode:');
    console.log(JSON.stringify({
      id: updated.id,
      name: updated.name,
      pathaoEnabled: updated.pathaoEnabled,
      pathaoMode: updated.pathaoMode,
      pathaoClientId: updated.pathaoClientId ? 'SET' : 'NOT SET',
      pathaoClientSecret: updated.pathaoClientSecret ? 'SET' : 'NOT SET',
      pathaoUsername: updated.pathaoUsername ? 'SET' : 'NOT SET',
      pathaoPassword: updated.pathaoPassword ? 'SET' : 'NOT SET',
      pathaoStoreId: updated.pathaoStoreId
    }, null, 2));

    console.log('\n✅ Store updated to sandbox mode successfully!');
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

updateToSandbox();
