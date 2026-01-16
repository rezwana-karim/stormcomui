const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

p.store.findFirst({
  where: { slug: 'demo-store' },
  select: { 
    id: true, 
    name: true, 
    bkashEnabled: true, 
    bkashSandboxMode: true,
    bkashAppKey: true,
    bkashAppSecret: true,
    bkashUsername: true,
    bkashPassword: true
  }
})
.then(r => console.log(JSON.stringify(r, null, 2)))
.finally(() => p.$disconnect());
