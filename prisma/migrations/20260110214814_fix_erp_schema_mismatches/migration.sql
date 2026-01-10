-- AlterEnum
ALTER TYPE "ErpReturnStatus" ADD VALUE IF NOT EXISTS 'POSTED';

-- AlterEnum
ALTER TYPE "PosPrescriptionStatus" ADD VALUE IF NOT EXISTS 'PENDING';
ALTER TYPE "PosPrescriptionStatus" ADD VALUE IF NOT EXISTS 'VERIFIED';

-- AlterTable: Add postedAt and postedBy to ErpGRN
ALTER TABLE "erp_grns" ADD COLUMN IF NOT EXISTS "postedAt" TIMESTAMP(3);
ALTER TABLE "erp_grns" ADD COLUMN IF NOT EXISTS "postedBy" TEXT;

-- AlterTable: Add postedAt and postedBy to ErpShipment
ALTER TABLE "erp_shipments" ADD COLUMN IF NOT EXISTS "postedAt" TIMESTAMP(3);
ALTER TABLE "erp_shipments" ADD COLUMN IF NOT EXISTS "postedBy" TEXT;

-- AlterTable: Add warehouseId, postedAt, and postedBy to ErpReturn
ALTER TABLE "erp_returns" ADD COLUMN IF NOT EXISTS "warehouseId" TEXT;
ALTER TABLE "erp_returns" ADD COLUMN IF NOT EXISTS "postedAt" TIMESTAMP(3);
ALTER TABLE "erp_returns" ADD COLUMN IF NOT EXISTS "postedBy" TEXT;

-- AlterTable: Add voidedTransactionCount and notes to PosCashierShift
ALTER TABLE "pos_cashier_shifts" ADD COLUMN IF NOT EXISTS "voidedTransactionCount" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "pos_cashier_shifts" ADD COLUMN IF NOT EXISTS "notes" TEXT;

-- AlterTable: Add fields to PosPrescription
ALTER TABLE "pos_prescriptions" ADD COLUMN IF NOT EXISTS "storeId" TEXT;
ALTER TABLE "pos_prescriptions" ADD COLUMN IF NOT EXISTS "filledAt" TIMESTAMP(3);
ALTER TABLE "pos_prescriptions" ADD COLUMN IF NOT EXISTS "customerPhone" TEXT;
ALTER TABLE "pos_prescriptions" ADD COLUMN IF NOT EXISTS "prescriberName" TEXT;
ALTER TABLE "pos_prescriptions" ADD COLUMN IF NOT EXISTS "prescriberLicense" TEXT;
ALTER TABLE "pos_prescriptions" ADD COLUMN IF NOT EXISTS "diagnosis" TEXT;
ALTER TABLE "pos_prescriptions" ADD COLUMN IF NOT EXISTS "notes" TEXT;
ALTER TABLE "pos_prescriptions" ADD COLUMN IF NOT EXISTS "verificationNotes" TEXT;

-- AlterTable: Add unitCost and locationId to ErpReturnDisposition
ALTER TABLE "erp_return_dispositions" ADD COLUMN IF NOT EXISTS "unitCost" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "erp_return_dispositions" ADD COLUMN IF NOT EXISTS "locationId" TEXT;

-- CreateTable: ErpInventoryAdjustment (if not exists)
CREATE TABLE IF NOT EXISTS "erp_inventory_adjustments" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "adjustmentNumber" TEXT NOT NULL,
    "adjustmentDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "itemId" TEXT NOT NULL,
    "lotId" TEXT NOT NULL,
    "warehouseId" TEXT NOT NULL,
    "locationId" TEXT,
    "quantityDelta" INTEGER NOT NULL,
    "unitCost" DOUBLE PRECISION NOT NULL,
    "reason" TEXT NOT NULL,
    "notes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "postedAt" TIMESTAMP(3),
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "erp_inventory_adjustments_pkey" PRIMARY KEY ("id")
);

-- CreateTable: ErpInventoryAdjustmentLine (if not exists)
CREATE TABLE IF NOT EXISTS "erp_inventory_adjustment_lines" (
    "id" TEXT NOT NULL,
    "adjustmentId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "lotId" TEXT NOT NULL,
    "quantityDelta" INTEGER NOT NULL,
    "unitCost" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "erp_inventory_adjustment_lines_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey: ErpInventoryAdjustmentLine to ErpInventoryAdjustment
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'erp_inventory_adjustment_lines_adjustmentId_fkey'
    ) THEN
        ALTER TABLE "erp_inventory_adjustment_lines" ADD CONSTRAINT "erp_inventory_adjustment_lines_adjustmentId_fkey" 
        FOREIGN KEY ("adjustmentId") REFERENCES "erp_inventory_adjustments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey: ErpInventoryAdjustmentLine to ErpItem
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'erp_inventory_adjustment_lines_itemId_fkey'
    ) THEN
        ALTER TABLE "erp_inventory_adjustment_lines" ADD CONSTRAINT "erp_inventory_adjustment_lines_itemId_fkey" 
        FOREIGN KEY ("itemId") REFERENCES "erp_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey: ErpInventoryAdjustmentLine to ErpLot
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'erp_inventory_adjustment_lines_lotId_fkey'
    ) THEN
        ALTER TABLE "erp_inventory_adjustment_lines" ADD CONSTRAINT "erp_inventory_adjustment_lines_lotId_fkey" 
        FOREIGN KEY ("lotId") REFERENCES "erp_lots"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey: ErpReturnLine to ErpItem
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'erp_return_lines_itemId_fkey'
    ) THEN
        ALTER TABLE "erp_return_lines" ADD CONSTRAINT "erp_return_lines_itemId_fkey" 
        FOREIGN KEY ("itemId") REFERENCES "erp_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey: ErpReturnDisposition to ErpReturnLine
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'erp_return_dispositions_returnLineId_fkey'
    ) THEN
        ALTER TABLE "erp_return_dispositions" ADD CONSTRAINT "erp_return_dispositions_returnLineId_fkey" 
        FOREIGN KEY ("returnLineId") REFERENCES "erp_return_lines"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey: ErpSalesOrder to Customer
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'erp_sales_orders_customerId_fkey'
    ) THEN
        ALTER TABLE "erp_sales_orders" ADD CONSTRAINT "erp_sales_orders_customerId_fkey" 
        FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- CreateIndex
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'erp_inventory_adjustments_organizationId_adjustmentNumber_key') THEN
        CREATE UNIQUE INDEX "erp_inventory_adjustments_organizationId_adjustmentNumber_key" 
        ON "erp_inventory_adjustments"("organizationId", "adjustmentNumber");
    END IF;
END $$;

-- CreateIndex
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'erp_inventory_adjustments_organizationId_adjustmentDate_idx') THEN
        CREATE INDEX "erp_inventory_adjustments_organizationId_adjustmentDate_idx" 
        ON "erp_inventory_adjustments"("organizationId", "adjustmentDate");
    END IF;
END $$;

-- CreateIndex
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'erp_inventory_adjustments_itemId_idx') THEN
        CREATE INDEX "erp_inventory_adjustments_itemId_idx" 
        ON "erp_inventory_adjustments"("itemId");
    END IF;
END $$;

-- CreateIndex
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'erp_inventory_adjustments_warehouseId_idx') THEN
        CREATE INDEX "erp_inventory_adjustments_warehouseId_idx" 
        ON "erp_inventory_adjustments"("warehouseId");
    END IF;
END $$;

-- CreateIndex
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'erp_inventory_adjustments_status_idx') THEN
        CREATE INDEX "erp_inventory_adjustments_status_idx" 
        ON "erp_inventory_adjustments"("status");
    END IF;
END $$;

-- CreateIndex
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'erp_inventory_adjustment_lines_adjustmentId_idx') THEN
        CREATE INDEX "erp_inventory_adjustment_lines_adjustmentId_idx" 
        ON "erp_inventory_adjustment_lines"("adjustmentId");
    END IF;
END $$;

-- CreateIndex
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'erp_inventory_adjustment_lines_itemId_idx') THEN
        CREATE INDEX "erp_inventory_adjustment_lines_itemId_idx" 
        ON "erp_inventory_adjustment_lines"("itemId");
    END IF;
END $$;

-- CreateIndex
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'erp_inventory_adjustment_lines_lotId_idx') THEN
        CREATE INDEX "erp_inventory_adjustment_lines_lotId_idx" 
        ON "erp_inventory_adjustment_lines"("lotId");
    END IF;
END $$;

-- CreateIndex: Add index on warehouseId for ErpReturn
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'erp_returns_warehouseId_idx') THEN
        CREATE INDEX "erp_returns_warehouseId_idx" 
        ON "erp_returns"("warehouseId");
    END IF;
END $$;

-- CreateIndex: Add index on returnLineId for ErpReturnDisposition
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'erp_return_dispositions_returnLineId_idx') THEN
        CREATE INDEX "erp_return_dispositions_returnLineId_idx" 
        ON "erp_return_dispositions"("returnLineId");
    END IF;
END $$;

-- CreateIndex: Add index on itemId for ErpReturnLine
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'erp_return_lines_itemId_idx') THEN
        CREATE INDEX "erp_return_lines_itemId_idx" 
        ON "erp_return_lines"("itemId");
    END IF;
END $$;

-- CreateIndex: Add indexes for PosPrescription
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'pos_prescriptions_organizationId_storeId_status_idx') THEN
        CREATE INDEX "pos_prescriptions_organizationId_storeId_status_idx" 
        ON "pos_prescriptions"("organizationId", "storeId", "status");
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'pos_prescriptions_storeId_status_idx') THEN
        CREATE INDEX "pos_prescriptions_storeId_status_idx" 
        ON "pos_prescriptions"("storeId", "status");
    END IF;
END $$;
