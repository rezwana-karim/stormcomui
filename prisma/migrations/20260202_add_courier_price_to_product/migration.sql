-- Add courier price columns to Product table
ALTER TABLE "Product"
  ADD COLUMN "courierPriceInsideDhaka" DOUBLE PRECISION NOT NULL DEFAULT 0,
  ADD COLUMN "courierPriceOutsideDhaka" DOUBLE PRECISION NOT NULL DEFAULT 0;
