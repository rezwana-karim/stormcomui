#!/usr/bin/env node

/**
 * Diagnostic Script: Facebook Integration Relationship Issue
 * 
 * ⚠️ SECURITY WARNING: DEVELOPMENT USE ONLY ⚠️
 * 
 * This script is intended for local development troubleshooting only.
 * DO NOT run in production environments. It:
 * - Accesses sensitive data (tokens, user information)
 * - Bypasses normal authorization checks
 * - Logs potentially sensitive information to console
 * 
 * This script diagnoses why the status API can't find the FacebookIntegration
 * even though the OAuth callback successfully creates it.
 * 
 * Run: node scripts/diagnose-facebook-integration.mjs <userId>
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Mask sensitive data for safe logging.
 * Shows first 4 and last 4 characters, masks the middle.
 */
function maskSensitiveData(data) {
  if (!data || typeof data !== 'string' || data.length < 12) {
    return '****';
  }
  return `${data.substring(0, 4)}****${data.substring(data.length - 4)}`;
}

async function diagnose(userId) {
  // Security check - warn about development-only use
  if (process.env.NODE_ENV === 'production') {
    console.error('❌ ERROR: This script should not be run in production environments');
    console.error('   It may expose sensitive data. Exiting.');
    process.exit(1);
  }

  console.log('\n⚠️  WARNING: This script is for DEVELOPMENT use only');
  console.log('   Sensitive data may be logged. Do not share output publicly.\n');
  
  console.log('🔍 Diagnosing Facebook Integration for userId:', maskSensitiveData(userId));
  console.log('='.repeat(80));

  try {
    // Step 1: Find all memberships for this user
    console.log('\n📋 Step 1: Finding user memberships...');
    const memberships = await prisma.membership.findMany({
      where: { userId },
      include: {
        organization: true,
      },
    });

    if (memberships.length === 0) {
      console.log('❌ No memberships found for this user');
      return;
    }

    console.log(`✅ Found ${memberships.length} membership(s):`);
    memberships.forEach((m, i) => {
      console.log(`   ${i + 1}. Organization: ${m.organization.name} (${m.organization.id})`);
      console.log(`      Role: ${m.role}`);
    });

    // Step 2: Check which organizations have stores
    console.log('\n🏪 Step 2: Finding stores for these organizations...');
    for (const membership of memberships) {
      const store = await prisma.store.findUnique({
        where: { organizationId: membership.organizationId },
        include: {
          facebookIntegration: true,
        },
      });

      if (store) {
        console.log(`✅ Store found for ${membership.organization.name}:`);
        console.log(`   Store ID: ${store.id}`);
        console.log(`   Store Name: ${store.name}`);
        console.log(`   Store Slug: ${store.slug}`);
        
        if (store.facebookIntegration) {
          console.log(`   ✅ FacebookIntegration found:`);
          console.log(`      Integration ID: ${store.facebookIntegration.id}`);
          console.log(`      Page ID: ${store.facebookIntegration.pageId || 'NOT SET'}`);
          console.log(`      Page Name: ${store.facebookIntegration.pageName || 'NOT SET'}`);
          console.log(`      Is Active: ${store.facebookIntegration.isActive}`);
          console.log(`      OAuth State: ${store.facebookIntegration.oauthState || 'NULL'}`);
          console.log(`      Created: ${store.facebookIntegration.createdAt}`);
          console.log(`      Updated: ${store.facebookIntegration.updatedAt}`);
        } else {
          console.log(`   ❌ No FacebookIntegration found for this store`);
        }
      } else {
        console.log(`❌ No store found for ${membership.organization.name}`);
      }
    }

    // Step 3: Simulate STATUS API query
    console.log('\n🔬 Step 3: Simulating STATUS API query...');
    const statusApiResult = await prisma.membership.findFirst({
      where: { userId },
      include: {
        organization: {
          include: {
            store: {
              include: {
                facebookIntegration: true,
              },
            },
          },
        },
      },
    });

    if (!statusApiResult) {
      console.log('❌ Status API would return: No membership found');
    } else if (!statusApiResult.organization?.store) {
      console.log('❌ Status API would return: Store not found (404)');
    } else if (!statusApiResult.organization.store.facebookIntegration) {
      console.log('⚠️  Status API would return: { connected: false }');
      console.log('    BUT the integration might exist for a DIFFERENT organization!');
    } else {
      console.log('✅ Status API would return: Connected!');
      console.log(`   Integration found for: ${statusApiResult.organization.name}`);
      console.log(`   Page: ${statusApiResult.organization.store.facebookIntegration.pageName}`);
    }

    // Step 4: Find ALL FacebookIntegrations for any store the user has access to
    console.log('\n🔍 Step 4: Finding ALL FacebookIntegrations across all accessible stores...');
    const allIntegrations = await prisma.facebookIntegration.findMany({
      where: {
        store: {
          organization: {
            memberships: {
              some: { userId },
            },
          },
        },
      },
      include: {
        store: {
          include: {
            organization: true,
          },
        },
      },
    });

    if (allIntegrations.length === 0) {
      console.log('❌ No FacebookIntegrations found for any accessible store');
    } else {
      console.log(`✅ Found ${allIntegrations.length} FacebookIntegration(s):`);
      allIntegrations.forEach((integration, i) => {
        console.log(`   ${i + 1}. Organization: ${integration.store.organization.name}`);
        console.log(`      Store: ${integration.store.name}`);
        console.log(`      Page: ${integration.pageName || 'NOT SET'}`);
        console.log(`      Active: ${integration.isActive}`);
        console.log(`      OAuth State: ${integration.oauthState || 'NULL'}`);
      });
    }

    // Step 5: Check for orphaned integrations
    console.log('\n⚠️  Step 5: Checking for OAuth state issues...');
    const orphanedIntegrations = await prisma.facebookIntegration.findMany({
      where: {
        oauthState: { not: null },
        store: {
          organization: {
            memberships: {
              some: { userId },
            },
          },
        },
      },
      include: {
        store: {
          include: {
            organization: true,
          },
        },
      },
    });

    if (orphanedIntegrations.length > 0) {
      console.log(`⚠️  Found ${orphanedIntegrations.length} integration(s) with pending OAuth state:`);
      orphanedIntegrations.forEach((integration, i) => {
        console.log(`   ${i + 1}. Organization: ${integration.store.organization.name}`);
        console.log(`      Store: ${integration.store.name}`);
        console.log(`      OAuth State: ${integration.oauthState}`);
        console.log(`      This integration was created but never completed OAuth callback!`);
      });
    } else {
      console.log('✅ No orphaned integrations with pending OAuth state');
    }

    // Root Cause Analysis
    console.log('\n' + '='.repeat(80));
    console.log('🎯 ROOT CAUSE ANALYSIS:');
    console.log('='.repeat(80));

    if (memberships.length > 1) {
      console.log('⚠️  MULTI-TENANCY ISSUE DETECTED:');
      console.log('   This user has multiple memberships.');
      console.log('   The STATUS API uses findFirst() which returns an ARBITRARY membership.');
      console.log('   The OAuth callback creates an integration for a SPECIFIC store.');
      console.log('   If findFirst() returns a different membership, the integration won\'t be found!');
      console.log('\n💡 FIX: The status API should accept organizationId parameter to query the');
      console.log('   correct organization, not rely on findFirst().');
    } else if (memberships.length === 1 && statusApiResult?.organization?.store?.facebookIntegration) {
      console.log('✅ No issue detected - integration should be visible to status API');
    } else {
      console.log('⚠️  Relationship chain may be broken - check if:');
      console.log('   1. The store exists for this organization');
      console.log('   2. The FacebookIntegration was created for the correct storeId');
      console.log('   3. The OAuth callback completed successfully');
    }

  } catch (error) {
    console.error('❌ Error during diagnosis:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Get userId from command line
const userId = process.argv[2];

if (!userId) {
  console.error('Usage: node scripts/diagnose-facebook-integration.mjs <userId>');
  process.exit(1);
}

diagnose(userId);
