ALTER TABLE "integration_destinations"
ADD COLUMN "eventTypes" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

CREATE INDEX "integration_destinations_eventTypes_idx"
ON "integration_destinations" USING GIN ("eventTypes");
