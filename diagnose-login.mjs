#!/usr/bin/env node
/**
 * Diagnose super admin login issues
 * Checks database, account status, password hash, credentials
 */

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function diagnoseLoginIssues() {
  try {
    console.log('🔍 Super Admin Login Diagnosis\n');

    // Check for super admin users
    const superAdmins = await prisma.user.findMany({
      where: { isSuperAdmin: true },
      select: {
        id: true,
        email: true,
        name: true,
        accountStatus: true,
        emailVerified: true,
        passwordHash: true,
        createdAt: true
      }
    });

    console.log('👤 Super Admin Users Found: ' + (superAdmins.length || 0) + '\n');

    if (superAdmins.length === 0) {
      console.log('❌ No super admin users found!\n');
      console.log('✅ Solution: Run the setup script');
      console.log('   node setup-super-admin.mjs\n');
    } else {
      superAdmins.forEach((admin, i) => {
        console.log(`${i + 1}. ${admin.name || 'Unknown'} (${admin.email})`);
        console.log(`   ID: ${admin.id}`);
        console.log(`   Status: ${admin.accountStatus}`);
        console.log(`   Email Verified: ${admin.emailVerified ? '✅ Yes' : '❌ No'}`);
        console.log(`   Password Hash: ${admin.passwordHash ? '✅ Set' : '❌ Missing'}`);
        console.log(`   Created: ${admin.createdAt.toISOString()}\n`);

        // Check for issues
        const issues = [];
        if (admin.accountStatus !== 'APPROVED') {
          issues.push(`Account status is ${admin.accountStatus}, should be APPROVED`);
        }
        if (!admin.passwordHash) {
          issues.push('No password hash - cannot login with password');
        }
        if (!admin.emailVerified) {
          issues.push('Email not verified');
        }

        if (issues.length > 0) {
          console.log(`   ⚠️  Issues found:`);
          issues.forEach(issue => {
            console.log(`      - ${issue}`);
          });
          console.log();
        }
      });
    }

    // Check all users
    const allUsers = await prisma.user.findMany({
      select: {
        email: true,
        name: true,
        isSuperAdmin: true,
        accountStatus: true,
        emailVerified: true,
        passwordHash: true
      }
    });

    console.log(`\n📋 All Users (Total: ${allUsers.length}):\n`);
    allUsers.forEach(user => {
      const status = user.accountStatus === 'APPROVED' ? '✅' : '⚠️';
      const pwd = user.passwordHash ? '✅' : '❌';
      const verified = user.emailVerified ? '✅' : '❌';
      const admin = user.isSuperAdmin ? '👑' : '👤';
      console.log(`${admin} ${status} ${user.email}`);
      console.log(`   Password: ${pwd} | Verified: ${verified} | Status: ${user.accountStatus}`);
    });

    // Test credentials
    console.log('\n\n🧪 Testing Default Credentials\n');
    const testEmail = 'admin@example.com';
    const testPassword = 'Admin@123';

    const user = await prisma.user.findUnique({
      where: { email: testEmail }
    });

    if (!user) {
      console.log(`❌ User ${testEmail} not found`);
      console.log(`✅ Create it: node setup-super-admin.mjs\n`);
    } else {
      console.log(`✅ User found: ${user.email}`);

      // Test password
      if (!user.passwordHash) {
        console.log(`❌ No password hash set`);
        console.log(`✅ Fix it: node setup-super-admin.mjs\n`);
      } else {
        const passwordValid = await bcrypt.compare(testPassword, user.passwordHash);
        if (passwordValid) {
          console.log(`✅ Password is correct`);
        } else {
          console.log(`❌ Password is incorrect`);
          console.log(`✅ Reset it: node setup-super-admin.mjs\n`);
        }
      }

      // Test account status
      if (user.accountStatus === 'APPROVED') {
        console.log(`✅ Account status: APPROVED`);
      } else {
        console.log(`❌ Account status: ${user.accountStatus} (should be APPROVED)`);
        console.log(`✅ Fix it: node setup-super-admin.mjs\n`);
      }

      // Test super admin flag
      if (user.isSuperAdmin) {
        console.log(`✅ Is super admin: Yes`);
      } else {
        console.log(`❌ Is super admin: No`);
        console.log(`✅ Fix it: node setup-super-admin.mjs\n`);
      }
    }

    // Recommendations
    console.log('\n\n💡 Recommendations:\n');
    
    if (superAdmins.length === 0 || !superAdmins[0].passwordHash) {
      console.log('1. Run setup script to create/update super admin:');
      console.log('   node setup-super-admin.mjs\n');
    }

    if (allUsers.some(u => u.accountStatus !== 'APPROVED' && u.isSuperAdmin)) {
      console.log('2. Some super admins have wrong account status');
      console.log('   node setup-super-admin.mjs\n');
    }

    console.log('✅ Login should work with:');
    console.log('   Email: admin@example.com');
    console.log('   Password: Admin@123\n');

    console.log('3. If still having issues:');
    console.log('   - Clear browser cache: Ctrl+Shift+Del');
    console.log('   - Try magic link instead');
    console.log('   - Check dev server logs: npm run dev\n');

  } catch (error) {
    console.error('❌ Error:', error instanceof Error ? error.message : error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

diagnoseLoginIssues();
