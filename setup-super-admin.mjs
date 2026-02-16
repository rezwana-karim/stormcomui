#!/usr/bin/env node
/**
 * Create or update super admin user with password for testing
 * This allows super admin to login with email + password instead of magic link
 * 
 * WARNING: This script should NOT contain hardcoded passwords in version control.
 * Load credentials from environment variables or prompt for input.
 */

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function createSuperAdmin() {
  try {
    console.log('🔐 Super Admin Setup\n');

    // SECURITY: Load from environment variables instead of hardcoding
    const email = process.env.SUPER_ADMIN_EMAIL || 'admin@example.com';
    const password = process.env.SUPER_ADMIN_PASSWORD || 'CHANGE_THIS_PASSWORD';
    const name = process.env.SUPER_ADMIN_NAME || 'Super Admin';

    if (password === 'CHANGE_THIS_PASSWORD') {
      console.error('⚠️  ERROR: Please set SUPER_ADMIN_PASSWORD environment variable');
      console.error('   Example: SUPER_ADMIN_PASSWORD=YourSecurePassword node setup-super-admin.mjs');
      process.exit(1);
    }

    console.log(`📝 Creating super admin user:`);
    console.log(`   Email: ${email}`);
    console.log(`   Name: ${name}`);
    console.log('   Password: ******* (from environment variable)\n');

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
