/**
 * Seed ERP Demo Data
 * 
 * Creates a complete demo organization with:
 * - Users with different roles
 * - Master data (items, suppliers, warehouses, COA)
 * - Transactions (POs, GRNs, journals, AR/AP invoices)
 */

import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting ERP demo data seed...");

  // 1. Create Demo Organization
  console.log("📦 Creating organization...");
  const org = await prisma.organization.upsert({
    where: { slug: "acme-pharma" },
    update: {},
    create: {
      name: "Acme Pharma Ltd",
      slug: "acme-pharma",
      type: "WHOLESALE",
      industry: "PHARMACEUTICAL",
      settings: JSON.stringify({
        currency: "USD",
        timezone: "America/New_York",
        fiscalYearStart: "01-01",
      }),
    },
  });
  console.log(`✓ Organization created: ${org.name}`);

  // 2. Create Users with Different Roles
  console.log("👥 Creating users...");
  const users = await Promise.all([
    prisma.user.upsert({
      where: { email: "operator@acmepharma.com" },
      update: {},
      create: {
        email: "operator@acmepharma.com",
        name: "John Operator",
        emailVerified: new Date(),
        accountStatus: "ACTIVE",
      },
    }),
    prisma.user.upsert({
      where: { email: "manager@acmepharma.com" },
      update: {},
      create: {
        email: "manager@acmepharma.com",
        name: "Sarah Manager",
        emailVerified: new Date(),
        accountStatus: "ACTIVE",
      },
    }),
    prisma.user.upsert({
      where: { email: "auditor@acmepharma.com" },
      update: {},
      create: {
        email: "auditor@acmepharma.com",
        name: "Mike Auditor",
        emailVerified: new Date(),
        accountStatus: "ACTIVE",
      },
    }),
  ]);

  // Create memberships
  await Promise.all(
    users.map((user, index) => {
      const role = ["OPERATOR", "MANAGER", "AUDITOR"][index] as
        | "OPERATOR"
        | "MANAGER"
        | "AUDITOR";
      return prisma.membership.upsert({
        where: {
          userId_organizationId: {
            userId: user.id,
            organizationId: org.id,
          },
        },
        update: {},
        create: {
          userId: user.id,
          organizationId: org.id,
          role,
        },
      });
    })
  );
  console.log(`✓ Created ${users.length} users with memberships`);

  // 3. Create Chart of Accounts
  console.log("📊 Creating Chart of Accounts...");
  const accounts = await Promise.all([
    // Assets
    prisma.erpChartOfAccount.create({
      data: {
        organizationId: org.id,
        accountCode: "1000",
        accountName: "Cash",
        accountType: "ASSET",
        isControl: false,
      },
    }),
    prisma.erpChartOfAccount.create({
      data: {
        organizationId: org.id,
        accountCode: "1200",
        accountName: "Accounts Receivable",
        accountType: "ASSET",
        isControl: true,
      },
    }),
    prisma.erpChartOfAccount.create({
      data: {
        organizationId: org.id,
        accountCode: "1300",
        accountName: "Inventory",
        accountType: "ASSET",
        isControl: true,
      },
    }),
    // Liabilities
    prisma.erpChartOfAccount.create({
      data: {
        organizationId: org.id,
        accountCode: "2000",
        accountName: "Accounts Payable",
        accountType: "LIABILITY",
        isControl: true,
      },
    }),
    // Equity
    prisma.erpChartOfAccount.create({
      data: {
        organizationId: org.id,
        accountCode: "3000",
        accountName: "Owner's Equity",
        accountType: "EQUITY",
        isControl: false,
      },
    }),
    // Revenue
    prisma.erpChartOfAccount.create({
      data: {
        organizationId: org.id,
        accountCode: "4000",
        accountName: "Sales Revenue",
        accountType: "REVENUE",
        isControl: false,
      },
    }),
    // Expenses
    prisma.erpChartOfAccount.create({
      data: {
        organizationId: org.id,
        accountCode: "5000",
        accountName: "Cost of Goods Sold",
        accountType: "EXPENSE",
        isControl: false,
      },
    }),
    prisma.erpChartOfAccount.create({
      data: {
        organizationId: org.id,
        accountCode: "5100",
        accountName: "Operating Expenses",
        accountType: "EXPENSE",
        isControl: false,
      },
    }),
  ]);
  console.log(`✓ Created ${accounts.length} GL accounts`);

  // 4. Create Suppliers
  console.log("🏭 Creating suppliers...");
  const suppliers = await Promise.all([
    prisma.erpSupplier.create({
      data: {
        organizationId: org.id,
        code: "SUP001",
        name: "PharmaCorp International",
        approvalStatus: "APPROVED",
        leadTimeDays: 14,
        paymentTermsDays: 30,
        taxId: "123-456-7890",
        contactInfo: JSON.stringify({
          email: "orders@pharmacorp.com",
          phone: "+1-555-0100",
          address: "123 Medical Plaza, Boston, MA 02101",
          contact_person: "Dr. James Wilson",
        }),
      },
    }),
    prisma.erpSupplier.create({
      data: {
        organizationId: org.id,
        code: "SUP002",
        name: "MediSupply Co",
        approvalStatus: "APPROVED",
        leadTimeDays: 7,
        paymentTermsDays: 45,
        contactInfo: JSON.stringify({
          email: "sales@medisupply.com",
          phone: "+1-555-0200",
          contact_person: "Lisa Chen",
        }),
      },
    }),
    prisma.erpSupplier.create({
      data: {
        organizationId: org.id,
        code: "SUP003",
        name: "Global Pharma Ltd",
        approvalStatus: "PENDING",
        leadTimeDays: 21,
        paymentTermsDays: 30,
        contactInfo: JSON.stringify({
          email: "info@globalpharma.com",
          phone: "+1-555-0300",
        }),
      },
    }),
  ]);
  console.log(`✓ Created ${suppliers.length} suppliers`);

  // 5. Create Warehouses
  console.log("🏢 Creating warehouses...");
  const warehouse1 = await prisma.erpWarehouse.create({
    data: {
      organizationId: org.id,
      code: "WH-MAIN",
      name: "Main Warehouse",
      address: "100 Storage Drive, Newark, NJ 07102",
    },
  });

  const warehouse2 = await prisma.erpWarehouse.create({
    data: {
      organizationId: org.id,
      code: "WH-SEC",
      name: "Secondary Warehouse",
      address: "250 Distribution Blvd, Philadelphia, PA 19103",
    },
  });

  // Create locations
  const locations = await Promise.all([
    prisma.erpLocation.create({
      data: {
        warehouseId: warehouse1.id,
        code: "A-01-01",
        zone: "A",
        aisle: "01",
        bin: "01",
        storageCondition: "Room Temperature",
      },
    }),
    prisma.erpLocation.create({
      data: {
        warehouseId: warehouse1.id,
        code: "A-01-02",
        zone: "A",
        aisle: "01",
        bin: "02",
        storageCondition: "Room Temperature",
      },
    }),
    prisma.erpLocation.create({
      data: {
        warehouseId: warehouse1.id,
        code: "B-01-01",
        zone: "B",
        aisle: "01",
        bin: "01",
        storageCondition: "Refrigerated 2-8°C",
      },
    }),
    prisma.erpLocation.create({
      data: {
        warehouseId: warehouse2.id,
        code: "C-01-01",
        zone: "C",
        aisle: "01",
        bin: "01",
        storageCondition: "Room Temperature",
      },
    }),
  ]);
  console.log(`✓ Created 2 warehouses with ${locations.length} locations`);

  // 6. Create Items
  console.log("💊 Creating pharmaceutical items...");
  const items = await Promise.all([
    prisma.erpItem.create({
      data: {
        organizationId: org.id,
        sku: "MED-001",
        name: "Amoxicillin 500mg",
        genericName: "Amoxicillin",
        brandName: "Amoxil",
        dosageForm: "Capsule",
        strength: "500mg",
        packSize: 30,
        uom: "BOX",
        storageCondition: "Room Temperature",
        requiresPrescription: true,
        shelfLifeDays: 730,
        minShelfLifeDays: 180,
        standardCost: 12.5,
        status: "ACTIVE",
      },
    }),
    prisma.erpItem.create({
      data: {
        organizationId: org.id,
        sku: "MED-002",
        name: "Ibuprofen 200mg",
        genericName: "Ibuprofen",
        dosageForm: "Tablet",
        strength: "200mg",
        packSize: 100,
        uom: "BOTTLE",
        storageCondition: "Room Temperature",
        requiresPrescription: false,
        shelfLifeDays: 1095,
        minShelfLifeDays: 365,
        standardCost: 8.75,
        status: "ACTIVE",
      },
    }),
    prisma.erpItem.create({
      data: {
        organizationId: org.id,
        sku: "MED-003",
        name: "Insulin Glargine 100U/mL",
        genericName: "Insulin Glargine",
        brandName: "Lantus",
        dosageForm: "Injection",
        strength: "100U/mL",
        packSize: 5,
        uom: "BOX",
        storageCondition: "Refrigerated 2-8°C",
        requiresPrescription: true,
        shelfLifeDays: 540,
        minShelfLifeDays: 90,
        standardCost: 185.0,
        status: "ACTIVE",
      },
    }),
    prisma.erpItem.create({
      data: {
        organizationId: org.id,
        sku: "MED-004",
        name: "Paracetamol Syrup 120mg/5mL",
        genericName: "Paracetamol",
        dosageForm: "Syrup",
        strength: "120mg/5mL",
        packSize: 1,
        uom: "BOTTLE",
        storageCondition: "Room Temperature",
        requiresPrescription: false,
        shelfLifeDays: 730,
        minShelfLifeDays: 180,
        standardCost: 5.25,
        status: "ACTIVE",
      },
    }),
    prisma.erpItem.create({
      data: {
        organizationId: org.id,
        sku: "MED-005",
        name: "Lisinopril 10mg",
        genericName: "Lisinopril",
        dosageForm: "Tablet",
        strength: "10mg",
        packSize: 90,
        uom: "BOTTLE",
        storageCondition: "Room Temperature",
        requiresPrescription: true,
        shelfLifeDays: 1095,
        minShelfLifeDays: 270,
        standardCost: 15.5,
        status: "ACTIVE",
      },
    }),
  ]);
  console.log(`✓ Created ${items.length} pharmaceutical items`);

  // 7. Create Purchase Orders
  console.log("📝 Creating purchase orders...");
  const po1 = await prisma.erpPurchaseOrder.create({
    data: {
      organizationId: org.id,
      supplierId: suppliers[0].id,
      poNumber: "PO-2026-001",
      status: "APPROVED",
      orderDate: new Date("2026-01-01"),
      expectedDate: new Date("2026-01-15"),
      totalAmount: 1500.0,
      approvedBy: users[1].id,
      approvedAt: new Date("2026-01-02"),
      lines: {
        create: [
          {
            itemId: items[0].id,
            quantity: 50,
            unitPrice: 12.5,
            totalPrice: 625.0,
            receivedQuantity: 50,
            remainingQuantity: 0,
          },
          {
            itemId: items[1].id,
            quantity: 100,
            unitPrice: 8.75,
            totalPrice: 875.0,
            receivedQuantity: 100,
            remainingQuantity: 0,
          },
        ],
      },
    },
  });

  const po2 = await prisma.erpPurchaseOrder.create({
    data: {
      organizationId: org.id,
      supplierId: suppliers[1].id,
      poNumber: "PO-2026-002",
      status: "APPROVED",
      orderDate: new Date("2026-01-05"),
      expectedDate: new Date("2026-01-12"),
      totalAmount: 2775.0,
      approvedBy: users[1].id,
      approvedAt: new Date("2026-01-05"),
      lines: {
        create: [
          {
            itemId: items[2].id,
            quantity: 10,
            unitPrice: 185.0,
            totalPrice: 1850.0,
            receivedQuantity: 0,
            remainingQuantity: 10,
          },
          {
            itemId: items[3].id,
            quantity: 100,
            unitPrice: 5.25,
            totalPrice: 525.0,
            receivedQuantity: 0,
            remainingQuantity: 100,
          },
          {
            itemId: items[4].id,
            quantity: 25,
            unitPrice: 15.5,
            totalPrice: 387.5,
            receivedQuantity: 5,
            remainingQuantity: 20,
          },
        ],
      },
    },
  });

  console.log(`✓ Created 2 purchase orders`);

  // 8. Create GRNs with Lots
  console.log("📦 Creating GRNs with lots...");
  
  // Get PO lines
  const po1Lines = await prisma.erpPurchaseOrderLine.findMany({
    where: { purchaseOrderId: po1.id },
  });

  // Create lots for GRN
  const lot1 = await prisma.erpLot.create({
    data: {
      organizationId: org.id,
      itemId: items[0].id,
      lotNumber: "LOT-AMX-2025-12",
      expiryDate: new Date("2027-12-31"),
      manufactureDate: new Date("2025-12-15"),
      supplierId: suppliers[0].id,
      status: "APPROVED",
      qaApprovedBy: users[2].id,
      qaApprovedAt: new Date("2026-01-17"),
    },
  });

  const lot2 = await prisma.erpLot.create({
    data: {
      organizationId: org.id,
      itemId: items[1].id,
      lotNumber: "LOT-IBU-2025-11",
      expiryDate: new Date("2028-11-30"),
      manufactureDate: new Date("2025-11-20"),
      supplierId: suppliers[0].id,
      status: "APPROVED",
      qaApprovedBy: users[2].id,
      qaApprovedAt: new Date("2026-01-17"),
    },
  });

  const grn1 = await prisma.erpGRN.create({
    data: {
      organizationId: org.id,
      purchaseOrderId: po1.id,
      grnNumber: "GRN-2026-001",
      supplierId: suppliers[0].id,
      receiveDate: new Date("2026-01-16"),
      warehouseId: warehouse1.id,
      status: "POSTED",
      postedAt: new Date("2026-01-17"),
      postedBy: users[1].id,
      userId: users[0].id,
      lines: {
        create: [
          {
            poLineId: po1Lines[0].id,
            itemId: items[0].id,
            lotId: lot1.id,
            quantityReceived: 50,
            unitCost: 12.5,
            locationId: locations[0].id,
            status: "APPROVED",
          },
          {
            poLineId: po1Lines[1].id,
            itemId: items[1].id,
            lotId: lot2.id,
            quantityReceived: 100,
            unitCost: 8.75,
            locationId: locations[1].id,
            status: "APPROVED",
          },
        ],
      },
    },
  });

  console.log(`✓ Created 1 GRN with 2 lots`);

  // 9. Create GL Journals
  console.log("📒 Creating GL journals...");
  const journal1 = await prisma.erpGLJournal.create({
    data: {
      organizationId: org.id,
      journalNumber: "JE-2026-001",
      journalDate: new Date("2026-01-10"),
      description: "Initial capital contribution",
      status: "POSTED",
      postedBy: users[1].id,
      postedAt: new Date("2026-01-10"),
      lines: {
        create: [
          {
            accountId: accounts[0].id, // Cash
            debit: 50000,
            credit: 0,
            description: "Initial cash deposit",
          },
          {
            accountId: accounts[4].id, // Owner's Equity
            debit: 0,
            credit: 50000,
            description: "Owner capital contribution",
          },
        ],
      },
    },
  });

  const journal2 = await prisma.erpGLJournal.create({
    data: {
      organizationId: org.id,
      journalNumber: "JE-2026-002",
      journalDate: new Date("2026-01-12"),
      description: "Office supplies purchase",
      status: "DRAFT",
      lines: {
        create: [
          {
            accountId: accounts[7].id, // Operating Expenses
            debit: 350,
            credit: 0,
            description: "Office supplies",
          },
          {
            accountId: accounts[0].id, // Cash
            debit: 0,
            credit: 350,
            description: "Payment for supplies",
          },
        ],
      },
    },
  });

  console.log(`✓ Created 2 GL journals (1 posted, 1 draft)`);

  // 10. Create AR/AP Invoices
  console.log("💰 Creating AR/AP invoices...");
  
  const arInvoice = await prisma.erpARInvoice.create({
    data: {
      organizationId: org.id,
      invoiceNumber: "INV-AR-001",
      customerId: null,
      customerName: "City Hospital",
      invoiceDate: new Date("2026-01-08"),
      dueDate: new Date("2026-02-07"),
      totalAmount: 2500.0,
      paidAmount: 1000.0,
      status: "PARTIAL",
      payments: {
        create: [
          {
            organizationId: org.id,
            paymentNumber: "PAY-AR-001",
            paymentDate: new Date("2026-01-15"),
            paymentMethod: "BANK_TRANSFER",
            amount: 1000.0,
            notes: "Partial payment via wire transfer",
          },
        ],
      },
    },
  });

  const apInvoice = await prisma.erpAPInvoice.create({
    data: {
      organizationId: org.id,
      invoiceNumber: "INV-AP-001",
      supplierId: suppliers[0].id,
      invoiceDate: new Date("2026-01-16"),
      dueDate: new Date("2026-02-15"),
      totalAmount: 1500.0,
      paidAmount: 0,
      status: "OPEN",
    },
  });

  console.log(`✓ Created 1 AR invoice and 1 AP invoice`);

  // 11. Create Bank Account
  console.log("🏦 Creating bank account...");
  const bankAccount = await prisma.erpBankAccount.create({
    data: {
      organizationId: org.id,
      accountName: "Main Operating Account",
      accountNumber: "****1234",
      bankName: "First National Bank",
      glAccountId: accounts[0].id, // Cash
      currentBalance: 48650.0,
    },
  });
  console.log(`✓ Created bank account`);

  console.log("\n✅ Seed completed successfully!");
  console.log("\n📋 Summary:");
  console.log(`   Organization: ${org.name}`);
  console.log(`   Users: ${users.length}`);
  console.log(`   GL Accounts: ${accounts.length}`);
  console.log(`   Suppliers: ${suppliers.length}`);
  console.log(`   Warehouses: 2 (${locations.length} locations)`);
  console.log(`   Items: ${items.length}`);
  console.log(`   Purchase Orders: 2`);
  console.log(`   GRNs: 1`);
  console.log(`   GL Journals: 2`);
  console.log(`   AR Invoices: 1`);
  console.log(`   AP Invoices: 1`);
  console.log(`   Bank Accounts: 1`);
  console.log("\n🔑 Test Users:");
  console.log("   operator@acmepharma.com (OPERATOR)");
  console.log("   manager@acmepharma.com (MANAGER)");
  console.log("   auditor@acmepharma.com (AUDITOR)");
  console.log("\n💡 Use magic link authentication to login");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
