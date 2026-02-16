const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.findFirst({
    where: { email: 'owner@example.com' },
    include: {
      memberships: {
        include: {
          organization: {
            include: {
              store: {
                select: { id: true, name: true, slug: true }
              }
            }
          }
        }
      }
    }
  });
  console.log(JSON.stringify(user, null, 2));
  await prisma.$disconnect();
}

main();
