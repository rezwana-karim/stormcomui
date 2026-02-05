// scripts/clear-pathao-tokens.js
// Clear cached Pathao tokens to force re-authentication

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const storeId = 'cmjean8jl000ekab02lco3fjx';
  
  const store = await prisma.store.update({
    where: { id: storeId },
    data: {
      pathaoAccessToken: null,
      pathaoRefreshToken: null,
      pathaoTokenExpiry: null,
    },
    select: {
      name: true,
      pathaoAccessToken: true,
      pathaoRefreshToken: true,
    },
  });
  
  console.log('Cleared Pathao tokens for store:', store.name);
  console.log('Current token state:', {
    accessToken: store.pathaoAccessToken,
    refreshToken: store.pathaoRefreshToken,
  });
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
