ALTER TABLE "leads"
ADD COLUMN "idempotencyKey" TEXT;

CREATE UNIQUE INDEX "leads_idempotencyKey_key"
ON "leads"("idempotencyKey");
