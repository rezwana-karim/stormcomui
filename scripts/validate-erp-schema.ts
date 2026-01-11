/**
 * ERP Schema Validation Script
 * 
 * This script validates that all ERP models are correctly defined
 * and can be accessed via the Prisma client.
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function validateErpSchema() {
  console.log('🔍 Validating ERP Schema...\n');

  const validations = {
    masterData: [] as string[],
    inventory: [] as string[],
    procurement: [] as string[],
    sales: [] as string[],
    accounting: [] as string[],
    pos: [] as string[],
    errors: [] as string[],
  };

  try {
    // Master Data Models
    console.log('📦 Validating Master Data Models...');
    try {
      await prisma.erpItem.findMany({ take: 1 });
      validations.masterData.push('✅ ErpItem');
    } catch (e) {
      validations.errors.push(`❌ ErpItem: ${e}`);
    }

    try {
      await prisma.erpSupplier.findMany({ take: 1 });
      validations.masterData.push('✅ ErpSupplier');
    } catch (e) {
      validations.errors.push(`❌ ErpSupplier: ${e}`);
    }

    try {
      await prisma.erpWarehouse.findMany({ take: 1 });
      validations.masterData.push('✅ ErpWarehouse');
    } catch (e) {
      validations.errors.push(`❌ ErpWarehouse: ${e}`);
    }

    try {
      await prisma.erpLocation.findMany({ take: 1 });
      validations.masterData.push('✅ ErpLocation');
    } catch (e) {
      validations.errors.push(`❌ ErpLocation: ${e}`);
    }

    try {
      await prisma.erpChartOfAccount.findMany({ take: 1 });
      validations.masterData.push('✅ ErpChartOfAccount');
    } catch (e) {
      validations.errors.push(`❌ ErpChartOfAccount: ${e}`);
    }

    // Inventory Models
    console.log('📊 Validating Inventory Models...');
    try {
      await prisma.erpLot.findMany({ take: 1 });
      validations.inventory.push('✅ ErpLot');
    } catch (e) {
      validations.errors.push(`❌ ErpLot: ${e}`);
    }

    try {
      await prisma.erpInventoryLedger.findMany({ take: 1 });
      validations.inventory.push('✅ ErpInventoryLedger');
    } catch (e) {
      validations.errors.push(`❌ ErpInventoryLedger: ${e}`);
    }

    try {
      await prisma.erpStockBalance.findMany({ take: 1 });
      validations.inventory.push('✅ ErpStockBalance');
    } catch (e) {
      validations.errors.push(`❌ ErpStockBalance: ${e}`);
    }

    try {
      await prisma.erpInventoryAdjustment.findMany({ take: 1 });
      validations.inventory.push('✅ ErpInventoryAdjustment');
    } catch (e) {
      validations.errors.push(`❌ ErpInventoryAdjustment: ${e}`);
    }

    try {
      await prisma.erpInventoryAdjustmentLine.findMany({ take: 1 });
      validations.inventory.push('✅ ErpInventoryAdjustmentLine');
    } catch (e) {
      validations.errors.push(`❌ ErpInventoryAdjustmentLine: ${e}`);
    }

    // Procurement Models
    console.log('🛒 Validating Procurement Models...');
    try {
      await prisma.erpPurchaseOrder.findMany({ take: 1 });
      validations.procurement.push('✅ ErpPurchaseOrder');
    } catch (e) {
      validations.errors.push(`❌ ErpPurchaseOrder: ${e}`);
    }

    try {
      await prisma.erpPurchaseOrderLine.findMany({ take: 1 });
      validations.procurement.push('✅ ErpPurchaseOrderLine');
    } catch (e) {
      validations.errors.push(`❌ ErpPurchaseOrderLine: ${e}`);
    }

    try {
      await prisma.erpGRN.findMany({ take: 1 });
      validations.procurement.push('✅ ErpGRN');
    } catch (e) {
      validations.errors.push(`❌ ErpGRN: ${e}`);
    }

    try {
      await prisma.erpGRNLine.findMany({ take: 1 });
      validations.procurement.push('✅ ErpGRNLine');
    } catch (e) {
      validations.errors.push(`❌ ErpGRNLine: ${e}`);
    }

    try {
      await prisma.erpSupplierBill.findMany({ take: 1 });
      validations.procurement.push('✅ ErpSupplierBill');
    } catch (e) {
      validations.errors.push(`❌ ErpSupplierBill: ${e}`);
    }

    // Sales Models
    console.log('💰 Validating Sales Models...');
    try {
      await prisma.erpSalesOrder.findMany({ take: 1 });
      validations.sales.push('✅ ErpSalesOrder');
    } catch (e) {
      validations.errors.push(`❌ ErpSalesOrder: ${e}`);
    }

    try {
      await prisma.erpSalesOrderLine.findMany({ take: 1 });
      validations.sales.push('✅ ErpSalesOrderLine');
    } catch (e) {
      validations.errors.push(`❌ ErpSalesOrderLine: ${e}`);
    }

    try {
      await prisma.erpAllocation.findMany({ take: 1 });
      validations.sales.push('✅ ErpAllocation');
    } catch (e) {
      validations.errors.push(`❌ ErpAllocation: ${e}`);
    }

    try {
      await prisma.erpShipment.findMany({ take: 1 });
      validations.sales.push('✅ ErpShipment');
    } catch (e) {
      validations.errors.push(`❌ ErpShipment: ${e}`);
    }

    try {
      await prisma.erpShipmentLine.findMany({ take: 1 });
      validations.sales.push('✅ ErpShipmentLine');
    } catch (e) {
      validations.errors.push(`❌ ErpShipmentLine: ${e}`);
    }

    try {
      await prisma.erpReturn.findMany({ take: 1 });
      validations.sales.push('✅ ErpReturn');
    } catch (e) {
      validations.errors.push(`❌ ErpReturn: ${e}`);
    }

    try {
      await prisma.erpReturnLine.findMany({ take: 1 });
      validations.sales.push('✅ ErpReturnLine');
    } catch (e) {
      validations.errors.push(`❌ ErpReturnLine: ${e}`);
    }

    try {
      await prisma.erpReturnDisposition.findMany({ take: 1 });
      validations.sales.push('✅ ErpReturnDisposition');
    } catch (e) {
      validations.errors.push(`❌ ErpReturnDisposition: ${e}`);
    }

    // Accounting Models
    console.log('💵 Validating Accounting Models...');
    try {
      await prisma.erpGLJournal.findMany({ take: 1 });
      validations.accounting.push('✅ ErpGLJournal');
    } catch (e) {
      validations.errors.push(`❌ ErpGLJournal: ${e}`);
    }

    try {
      await prisma.erpGLJournalLine.findMany({ take: 1 });
      validations.accounting.push('✅ ErpGLJournalLine');
    } catch (e) {
      validations.errors.push(`❌ ErpGLJournalLine: ${e}`);
    }

    try {
      await prisma.erpPostingRule.findMany({ take: 1 });
      validations.accounting.push('✅ ErpPostingRule');
    } catch (e) {
      validations.errors.push(`❌ ErpPostingRule: ${e}`);
    }

    try {
      await prisma.erpARInvoice.findMany({ take: 1 });
      validations.accounting.push('✅ ErpARInvoice');
    } catch (e) {
      validations.errors.push(`❌ ErpARInvoice: ${e}`);
    }

    try {
      await prisma.erpAPInvoice.findMany({ take: 1 });
      validations.accounting.push('✅ ErpAPInvoice');
    } catch (e) {
      validations.errors.push(`❌ ErpAPInvoice: ${e}`);
    }

    try {
      await prisma.erpPayment.findMany({ take: 1 });
      validations.accounting.push('✅ ErpPayment');
    } catch (e) {
      validations.errors.push(`❌ ErpPayment: ${e}`);
    }

    try {
      await prisma.erpBankAccount.findMany({ take: 1 });
      validations.accounting.push('✅ ErpBankAccount');
    } catch (e) {
      validations.errors.push(`❌ ErpBankAccount: ${e}`);
    }

    try {
      await prisma.erpApprovalRequest.findMany({ take: 1 });
      validations.accounting.push('✅ ErpApprovalRequest');
    } catch (e) {
      validations.errors.push(`❌ ErpApprovalRequest: ${e}`);
    }

    // POS Models
    console.log('🏪 Validating POS Models...');
    try {
      await prisma.posCashierShift.findMany({ take: 1 });
      validations.pos.push('✅ PosCashierShift');
    } catch (e) {
      validations.errors.push(`❌ PosCashierShift: ${e}`);
    }

    try {
      await prisma.posPrescription.findMany({ take: 1 });
      validations.pos.push('✅ PosPrescription');
    } catch (e) {
      validations.errors.push(`❌ PosPrescription: ${e}`);
    }

    try {
      await prisma.posTransaction.findMany({ take: 1 });
      validations.pos.push('✅ PosTransaction');
    } catch (e) {
      validations.errors.push(`❌ PosTransaction: ${e}`);
    }

    try {
      await prisma.posTransactionLine.findMany({ take: 1 });
      validations.pos.push('✅ PosTransactionLine');
    } catch (e) {
      validations.errors.push(`❌ PosTransactionLine: ${e}`);
    }

    try {
      await prisma.posSyncQueue.findMany({ take: 1 });
      validations.pos.push('✅ PosSyncQueue');
    } catch (e) {
      validations.errors.push(`❌ PosSyncQueue: ${e}`);
    }

    // Print Results
    console.log('\n=== VALIDATION RESULTS ===\n');
    
    console.log('📦 Master Data Models:');
    validations.masterData.forEach(v => console.log(`   ${v}`));
    
    console.log('\n📊 Inventory Models:');
    validations.inventory.forEach(v => console.log(`   ${v}`));
    
    console.log('\n🛒 Procurement Models:');
    validations.procurement.forEach(v => console.log(`   ${v}`));
    
    console.log('\n💰 Sales Models:');
    validations.sales.forEach(v => console.log(`   ${v}`));
    
    console.log('\n💵 Accounting Models:');
    validations.accounting.forEach(v => console.log(`   ${v}`));
    
    console.log('\n🏪 POS Models:');
    validations.pos.forEach(v => console.log(`   ${v}`));

    if (validations.errors.length > 0) {
      console.log('\n❌ ERRORS:');
      validations.errors.forEach(e => console.log(`   ${e}`));
      process.exit(1);
    } else {
      const totalModels = 
        validations.masterData.length +
        validations.inventory.length +
        validations.procurement.length +
        validations.sales.length +
        validations.accounting.length +
        validations.pos.length;
      
      console.log(`\n✅ All ${totalModels} ERP/POS models validated successfully!\n`);
      process.exit(0);
    }
  } catch (error) {
    console.error('❌ Validation failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

validateErpSchema().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
