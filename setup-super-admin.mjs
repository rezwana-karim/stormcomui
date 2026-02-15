#!/usr/bin/env node
/**
 * Create or update super admin user with password for testing
 * This allows super admin to login with email + password instead of magic link
 */

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function createSuperAdmin() {
  try {
    console.log('🔐 Super Admin Setup\n');

    const email = 'admin@example.com';
    const password = 'Admin@123'; // Change this to a secure password
    const name = 'Super Admin';

    console.log(`📝 Creating super admin user:`);
    console.log(`   Email: ${email}`);
    console.log(`   Password: ${password}`);
    console.log(`   Name: ${name}\n`);

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    let user;

    if (existingUser) {
      console.log(`⚠️  User already exists. Updating...\n`);
      
      user = await prisma.user.update({
        where: { email },
        data: {
          passwordHash: hashedPassword,
          isSuperAdmin: true,
          accountStatus: 'APPROVED',
          name
        }
      });
      
      console.log(`✅ Super admin user updated:\n`);
    } else {
      user = await prisma.user.create({
        data: {
          email,
          name,
          passwordHash: hashedPassword,
          isSuperAdmin: true,
          accountStatus: 'APPROVED',
          emailVerified: new Date()
        }
      });
      
      console.log(`✅ Super admin user created:\n`);
    }

    console.log(`   ID: ${user.id}`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Name: ${user.name}`);
    console.log(`   Super Admin: ${user.isSuperAdmin}`);
    console.log(`   Account Status: ${user.accountStatus}`);
    console.log(`   Email Verified: ${user.emailVerified ? '✅ Yes' : '❌ No'}\n`);

    console.log('📋 How to Login:\n');
    console.log(`1. Go to http://localhost:3000/login`);
    console.log(`2. Select "Email/Password" tab`);
    console.log(`3. Enter email: ${email}`);
    console.log(`4. Enter password: ${password}`);
    console.log(`5. Click "Sign In"\n`);

    console.log('⚠️  IMPORTANT SECURITY NOTES:\n');
    console.log(`- Change the password to something secure in production`);
    console.log(`- Do NOT use "Admin@123" in real environments`);
    console.log(`- Always use email verification in production`);
    console.log(`- Enable 2FA for super admin accounts\n`);

    console.log('✅ Super admin setup complete!');

  } catch (error) {
    console.error('❌ Error:', error instanceof Error ? error.message : error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

createSuperAdmin();
