-- AlterTable
ALTER TABLE "facebook_integrations" ADD COLUMN     "instagramProductTagging" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "instagramShoppingEnabled" BOOLEAN NOT NULL DEFAULT false;
