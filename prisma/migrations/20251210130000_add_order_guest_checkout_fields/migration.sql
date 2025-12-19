-- AlterTable: Add guest checkout fields and order tracking fields to Order table (idempotent)
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'Order' AND column_name = 'customerEmail') THEN
        ALTER TABLE "Order" ADD COLUMN "customerEmail" TEXT;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'Order' AND column_name = 'customerName') THEN
        ALTER TABLE "Order" ADD COLUMN "customerName" TEXT;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'Order' AND column_name = 'customerPhone') THEN
        ALTER TABLE "Order" ADD COLUMN "customerPhone" TEXT;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'Order' AND column_name = 'idempotencyKey') THEN
        ALTER TABLE "Order" ADD COLUMN "idempotencyKey" TEXT;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'Order' AND column_name = 'stripePaymentIntentId') THEN
        ALTER TABLE "Order" ADD COLUMN "stripePaymentIntentId" TEXT;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'Order' AND column_name = 'deliveredAt') THEN
        ALTER TABLE "Order" ADD COLUMN "deliveredAt" TIMESTAMP(3);
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'Order' AND column_name = 'refundedAmount') THEN
        ALTER TABLE "Order" ADD COLUMN "refundedAmount" DOUBLE PRECISION;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'Order' AND column_name = 'refundReason') THEN
        ALTER TABLE "Order" ADD COLUMN "refundReason" TEXT;
    END IF;
END $$;

-- CreateIndex: Add composite unique constraint for idempotency key per store (idempotent)
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'Order_storeId_idempotencyKey_key') THEN
        CREATE UNIQUE INDEX "Order_storeId_idempotencyKey_key" ON "Order"("storeId", "idempotencyKey");
    END IF;
END $$;
