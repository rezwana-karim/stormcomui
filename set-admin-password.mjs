import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const admin = await prisma.user.findUnique({
    where: { email: 'admin@test.com' }
  });

  if (!admin) {
    console.error('Admin user not found');
    process.exit(1);
  }

  // Hash password using bcryptjs (which is already in dependencies)
  const hashedPassword = await bcrypt.hash('admin123', 10);

  // Update admin with password
  await prisma.user.update({
    where: { id: admin.id },
    data: { passwordHash: hashedPassword }
  });

  console.log('✅ Admin user ready for login:');
  console.log('   Email: admin@test.com');
  console.log('   Password: admin123');
  console.log('   Super Admin: true');
  
  await prisma.$disconnect();
}

main().catch(e => {
  console.error('Error:', e);
  process.exit(1);
});
