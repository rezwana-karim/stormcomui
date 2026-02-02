-- CreateTable
CREATE TABLE "facebook_batch_jobs" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "batchHandle" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "totalItems" INTEGER NOT NULL,
    "successCount" INTEGER NOT NULL DEFAULT 0,
    "errorCount" INTEGER NOT NULL DEFAULT 0,
    "errors" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "facebook_batch_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "facebook_batch_jobs_storeId_idx" ON "facebook_batch_jobs"("storeId");

-- CreateIndex
CREATE INDEX "facebook_batch_jobs_batchHandle_idx" ON "facebook_batch_jobs"("batchHandle");

-- CreateIndex
CREATE INDEX "facebook_batch_jobs_status_idx" ON "facebook_batch_jobs"("status");

-- CreateIndex
CREATE INDEX "facebook_batch_jobs_startedAt_idx" ON "facebook_batch_jobs"("startedAt");

-- AddForeignKey
ALTER TABLE "facebook_batch_jobs" ADD CONSTRAINT "facebook_batch_jobs_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;
