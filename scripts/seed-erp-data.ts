/**
 * ERP Seed Data Script
 * 
 * Creates initial master data for testing the Pharma ERP system:
 * - Chart of Accounts (GL)
 * - Sample Warehouses and Locations
 * - Sample Pharmaceutical Items
 * - Sample Suppliers
 * - Posting Rules for automated GL posting
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Default organization ID (use first organization from database or hardcoded for testing)
const DEFAULT_ORG_ID = 'test-org-id';

async function seedErpData() {
  console.log('🌱 Seeding ERP Master Data...\n');

  try {
    // Get the first organization from the database
    const org = await prisma.organization.findFirst();
    
    if (!org) {
      console.error('❌ No organization found. Please create an organization first.');
      process.exit(1);
    }

    const organizationId = org.id;
    console.log(`📦 Using Organization: ${org.name} (${organizationId})\n`);

    // 1. Create Chart of Accounts
    console.log('💵 Creating Chart of Accounts...');
    
    const accounts = [
      // Assets
      { code: '1000', name: 'ASSETS', type: 'ASSET' as const, isControl: true },
      { code: '1100', name: 'Current Assets', type: 'ASSET' as const, parent: '1000' },
      { code: '1110', name: 'Cash and Bank', type: 'ASSET' as const, parent: '1100' },
      { code: '1120', name: 'Accounts Receivable', type: 'ASSET' as const, parent: '1100', isControl: true },
      { code: '1130', name: 'Inventory', type: 'ASSET' as const, parent: '1100', isControl: true },
      { code: '1135', name: 'Goods Received Not Invoiced (GRNI)', type: 'ASSET' as const, parent: '1100' },
      
      // Liabilities
      { code: '2000', name: 'LIABILITIES', type: 'LIABILITY' as const, isControl: true },
      { code: '2100', name: 'Current Liabilities', type: 'LIABILITY' as const, parent: '2000' },
      { code: '2110', name: 'Accounts Payable', type: 'LIABILITY' as const, parent: '2100', isControl: true },
      
      // Equity
      { code: '3000', name: 'EQUITY', type: 'EQUITY' as const, isControl: true },
      { code: '3100', name: 'Retained Earnings', type: 'EQUITY' as const, parent: '3000' },
      
      // Revenue
      { code: '4000', name: 'REVENUE', type: 'REVENUE' as const, isControl: true },
      { code: '4100', name: 'Sales Revenue', type: 'REVENUE' as const, parent: '4000' },
      
      // Expenses
      { code: '5000', name: 'EXPENSES', type: 'EXPENSE' as const, isControl: true },
      { code: '5100', name: 'Cost of Goods Sold (COGS)', type: 'EXPENSE' as const, parent: '5000' },
      { code: '5200', name: 'Inventory Adjustments', type: 'EXPENSE' as const, parent: '5000' },
      { code: '5300', name: 'Inventory Write-offs', type: 'EXPENSE' as const, parent: '5000' },
    ];

    const accountMap = new Map<string, string>();

    for (const acc of accounts) {
      const parentId = acc.parent ? accountMap.get(acc.parent) : undefined;
      
      const account = await prisma.erpChartOfAccount.upsert({
        where: {
          organizationId_accountCode: {
            organizationId,
            accountCode: acc.code,
          },
        },
        update: {},
        create: {
          organizationId,
          accountCode: acc.code,
          accountName: acc.name,
          accountType: acc.type,
          isControl: acc.isControl || false,
          parentId,
          isActive: true,
        },
      });
      
      accountMap.set(acc.code, account.id);
      console.log(`   ✅ ${acc.code} - ${acc.name}`);
    }

    // 2. Create Posting Rules
    console.log('\n📋 Creating Posting Rules...');
    
    const inventoryAccountId = accountMap.get('1130')!;
    const grniAccountId = accountMap.get('1135')!;
    const cogsAccountId = accountMap.get('5100')!;
    const salesAccountId = accountMap.get('4100')!;
    const adjustmentExpenseId = accountMap.get('5200')!;

    const postingRules = [
      {
        eventType: 'GRN',
        inventoryAccountId,
        grniAccountId,
        description: 'Goods Receipt: Dr Inventory / Cr GRNI',
      },
      {
        eventType: 'SHIPMENT',
        inventoryAccountId,
        cogsAccountId,
        salesAccountId,
        description: 'Shipment: Dr COGS / Cr Inventory + create AR invoice',
      },
      {
        eventType: 'ADJUSTMENT',
        inventoryAccountId,
        expenseAccountId: adjustmentExpenseId,
        description: 'Inventory Adjustment',
      },
    ];

    for (const rule of postingRules) {
      await prisma.erpPostingRule.upsert({
        where: {
          organizationId_eventType: {
            organizationId,
            eventType: rule.eventType,
          },
        },
        update: {},
        create: {
          organizationId,
          eventType: rule.eventType,
          inventoryAccountId: rule.inventoryAccountId,
          grniAccountId: rule.grniAccountId,
          cogsAccountId: rule.cogsAccountId,
          salesAccountId: rule.salesAccountId,
          expenseAccountId: rule.expenseAccountId,
          isActive: true,
        },
      });
      console.log(`   ✅ ${rule.eventType} - ${rule.description}`);
    }

    // 3. Create Warehouses
    console.log('\n🏭 Creating Warehouses...');
    
    const warehouse1 = await prisma.erpWarehouse.upsert({
      where: {
        organizationId_code: {
          organizationId,
          code: 'WH-001',
        },
      },
      update: {},
      create: {
        organizationId,
        code: 'WH-001',
        name: 'Main Warehouse',
        address: '123 Pharmacy Street, Medical District',
        isActive: true,
      },
    });
    console.log(`   ✅ ${warehouse1.code} - ${warehouse1.name}`);

    const warehouse2 = await prisma.erpWarehouse.upsert({
      where: {
        organizationId_code: {
          organizationId,
          code: 'WH-002',
        },
      },
      update: {},
      create: {
        organizationId,
        code: 'WH-002',
        name: 'Cold Storage Facility',
        address: '456 Refrigeration Ave, Medical District',
        isActive: true,
      },
    });
    console.log(`   ✅ ${warehouse2.code} - ${warehouse2.name}`);

    // 4. Create Locations
    console.log('\n📍 Creating Storage Locations...');
    
    const locations = [
      { warehouseId: warehouse1.id, code: 'A-01-001', zone: 'A', aisle: '01', bin: '001', condition: 'Room Temperature' },
      { warehouseId: warehouse1.id, code: 'A-01-002', zone: 'A', aisle: '01', bin: '002', condition: 'Room Temperature' },
      { warehouseId: warehouse1.id, code: 'B-01-001', zone: 'B', aisle: '01', bin: '001', condition: 'Room Temperature', isRestricted: true },
      { warehouseId: warehouse2.id, code: 'C-01-001', zone: 'C', aisle: '01', bin: '001', condition: 'Refrigerated 2-8°C' },
      { warehouseId: warehouse2.id, code: 'C-01-002', zone: 'C', aisle: '01', bin: '002', condition: 'Frozen -20°C' },
    ];

    for (const loc of locations) {
      await prisma.erpLocation.upsert({
        where: {
          warehouseId_code: {
            warehouseId: loc.warehouseId,
            code: loc.code,
          },
        },
        update: {},
        create: {
          warehouseId: loc.warehouseId,
          code: loc.code,
          zone: loc.zone,
          aisle: loc.aisle,
          bin: loc.bin,
          storageCondition: loc.condition,
          isRestricted: loc.isRestricted || false,
          capacity: 1000,
        },
      });
      console.log(`   ✅ ${loc.code} - ${loc.condition}${loc.isRestricted ? ' (Restricted)' : ''}`);
    }

    // 5. Create Suppliers
    console.log('\n🏢 Creating Suppliers...');
    
    const suppliers = [
      {
        code: 'SUP-001',
        name: 'PharmaCorp International',
        status: 'APPROVED' as const,
        leadDays: 7,
        paymentTerms: 30,
        taxId: 'TAX-001',
        contact: { email: 'orders@pharmacorp.com', phone: '+1-555-0101' },
      },
      {
        code: 'SUP-002',
        name: 'MediSupply Ltd',
        status: 'APPROVED' as const,
        leadDays: 14,
        paymentTerms: 45,
        taxId: 'TAX-002',
        contact: { email: 'sales@medisupply.com', phone: '+1-555-0202' },
      },
      {
        code: 'SUP-003',
        name: 'Generic Drugs Inc',
        status: 'PENDING' as const,
        leadDays: 10,
        paymentTerms: 30,
        taxId: 'TAX-003',
        contact: { email: 'contact@genericdrugs.com', phone: '+1-555-0303' },
      },
    ];

    for (const sup of suppliers) {
      await prisma.erpSupplier.upsert({
        where: {
          organizationId_code: {
            organizationId,
            code: sup.code,
          },
        },
        update: {},
        create: {
          organizationId,
          code: sup.code,
          name: sup.name,
          approvalStatus: sup.status,
          leadTimeDays: sup.leadDays,
          paymentTermsDays: sup.paymentTerms,
          taxId: sup.taxId,
          contactInfo: JSON.stringify(sup.contact),
          isActive: true,
        },
      });
      console.log(`   ✅ ${sup.code} - ${sup.name} (${sup.status})`);
    }

    // 6. Create Pharmaceutical Items
    console.log('\n💊 Creating Pharmaceutical Items...');
    
    const items = [
      {
        sku: 'PARA-500',
        name: 'Paracetamol 500mg Tablets',
        genericName: 'Paracetamol',
        brandName: 'Tylenol',
        dosageForm: 'Tablet',
        strength: '500mg',
        packSize: 100,
        storageCondition: 'Room Temperature',
        requiresPrescription: false,
        shelfLifeDays: 730,
        minShelfLifeDays: 180,
        standardCost: 0.05,
        barcodes: ['5012345678901', '5012345678918'],
      },
      {
        sku: 'AMOX-250',
        name: 'Amoxicillin 250mg Capsules',
        genericName: 'Amoxicillin',
        brandName: 'Amoxil',
        dosageForm: 'Capsule',
        strength: '250mg',
        packSize: 21,
        storageCondition: 'Room Temperature',
        requiresPrescription: true,
        shelfLifeDays: 1095,
        minShelfLifeDays: 365,
        standardCost: 0.25,
        barcodes: ['5022345678901'],
      },
      {
        sku: 'INS-100U',
        name: 'Insulin Glargine 100 units/mL',
        genericName: 'Insulin Glargine',
        brandName: 'Lantus',
        dosageForm: 'Injection',
        strength: '100 units/mL',
        packSize: 5,
        storageCondition: 'Refrigerated 2-8°C',
        requiresPrescription: true,
        shelfLifeDays: 730,
        minShelfLifeDays: 365,
        standardCost: 45.00,
        barcodes: ['5032345678901'],
      },
      {
        sku: 'MORPH-10',
        name: 'Morphine Sulfate 10mg Tablets',
        genericName: 'Morphine Sulfate',
        brandName: 'MS Contin',
        dosageForm: 'Tablet',
        strength: '10mg',
        packSize: 60,
        storageCondition: 'Room Temperature',
        requiresPrescription: true,
        isControlledSubstance: true,
        scheduleClass: 'II',
        shelfLifeDays: 1825,
        minShelfLifeDays: 365,
        standardCost: 1.50,
        barcodes: ['5042345678901'],
      },
      {
        sku: 'IBUP-400',
        name: 'Ibuprofen 400mg Tablets',
        genericName: 'Ibuprofen',
        brandName: 'Advil',
        dosageForm: 'Tablet',
        strength: '400mg',
        packSize: 50,
        storageCondition: 'Room Temperature',
        requiresPrescription: false,
        shelfLifeDays: 1095,
        minShelfLifeDays: 180,
        standardCost: 0.08,
        barcodes: ['5052345678901'],
      },
    ];

    for (const item of items) {
      await prisma.erpItem.upsert({
        where: {
          organizationId_sku: {
            organizationId,
            sku: item.sku,
          },
        },
        update: {},
        create: {
          organizationId,
          sku: item.sku,
          name: item.name,
          genericName: item.genericName,
          brandName: item.brandName,
          dosageForm: item.dosageForm,
          strength: item.strength,
          packSize: item.packSize,
          uom: 'EA',
          storageCondition: item.storageCondition,
          requiresPrescription: item.requiresPrescription,
          isControlledSubstance: item.isControlledSubstance || false,
          scheduleClass: item.scheduleClass,
          shelfLifeDays: item.shelfLifeDays,
          minShelfLifeDays: item.minShelfLifeDays,
          standardCost: item.standardCost,
          barcodes: JSON.stringify(item.barcodes),
          status: 'ACTIVE',
        },
      });
      console.log(`   ✅ ${item.sku} - ${item.name}${item.isControlledSubstance ? ' (Schedule ' + item.scheduleClass + ')' : ''}`);
    }

    console.log('\n✅ ERP Master Data seeded successfully!\n');
    console.log('📊 Summary:');
    console.log(`   - Chart of Accounts: ${accounts.length} accounts`);
    console.log(`   - Posting Rules: ${postingRules.length} rules`);
    console.log(`   - Warehouses: 2 warehouses`);
    console.log(`   - Locations: ${locations.length} locations`);
    console.log(`   - Suppliers: ${suppliers.length} suppliers`);
    console.log(`   - Items: ${items.length} pharmaceutical items`);
    console.log('');

  } catch (error) {
    console.error('❌ Seeding failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

seedErpData().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
