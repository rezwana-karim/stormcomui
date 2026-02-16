-- DropIndex
DROP INDEX "facebook_products_integrationId_facebookProductId_key";

-- AlterTable
ALTER TABLE "facebook_products" ALTER COLUMN "facebookProductId" DROP NOT NULL;
