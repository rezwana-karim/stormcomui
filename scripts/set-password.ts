import prisma from '../src/lib/prisma';
import bcrypt from 'bcryptjs';

async function main() {
  // Update superadmin with a password
  const passwordHash = await bcrypt.hash('admin123', 12);
  
  const user = await prisma.user.update({
    where: { email: 'superadmin@example.com' },
    data: { passwordHash },
    select: { id: true, email: true, name: true, passwordHash: true }
  });
  
  console.log('Updated user:', user.email);
  console.log('Password set: admin123');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
