-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "channel" AS ENUM ('telegram', 'max', 'vk');

-- CreateEnum
CREATE TYPE "lead_type" AS ENUM ('reservation', 'feedback', 'promo');

-- CreateEnum
CREATE TYPE "lead_status" AS ENUM ('new', 'queued', 'sent', 'failed', 'closed');

-- CreateEnum
CREATE TYPE "delivery_status" AS ENUM ('pending', 'sent', 'failed');

-- CreateEnum
CREATE TYPE "message_direction" AS ENUM ('inbound', 'outbound');

-- CreateEnum
CREATE TYPE "processed_update_status" AS ENUM ('received', 'processed', 'failed');

-- CreateTable
CREATE TABLE "channel_users" (
    "id" TEXT NOT NULL,
    "channel" "channel" NOT NULL,
    "externalUserId" TEXT NOT NULL,
    "username" TEXT,
    "displayName" TEXT,
    "profileData" JSONB,
    "firstSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "channel_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conversations" (
    "id" TEXT NOT NULL,
    "channel" "channel" NOT NULL,
    "externalChatId" TEXT NOT NULL,
    "channelUserId" TEXT,
    "currentState" TEXT NOT NULL DEFAULT 'idle',
    "stateData" JSONB NOT NULL DEFAULT '{}',
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "closedAt" TIMESTAMP(3),

    CONSTRAINT "conversations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "leads" (
    "id" TEXT NOT NULL,
    "type" "lead_type" NOT NULL,
    "status" "lead_status" NOT NULL DEFAULT 'new',
    "channel" "channel" NOT NULL,
    "externalUserId" TEXT NOT NULL,
    "channelUserId" TEXT,
    "conversationId" TEXT,
    "payload" JSONB NOT NULL,
    "customerData" JSONB,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "closedAt" TIMESTAMP(3),

    CONSTRAINT "leads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_deliveries" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "destinationId" TEXT,
    "status" "delivery_status" NOT NULL DEFAULT 'pending',
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "requestData" JSONB,
    "responseData" JSONB,
    "errorCode" TEXT,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "sentAt" TIMESTAMP(3),

    CONSTRAINT "lead_deliveries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "message_logs" (
    "id" TEXT NOT NULL,
    "channel" "channel" NOT NULL,
    "direction" "message_direction" NOT NULL,
    "externalUserId" TEXT,
    "externalChatId" TEXT,
    "externalMessageId" TEXT,
    "externalUpdateId" TEXT,
    "eventType" TEXT,
    "text" TEXT,
    "payload" JSONB,
    "botResponse" JSONB,
    "channelUserId" TEXT,
    "conversationId" TEXT,
    "leadId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "message_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media_assets" (
    "id" TEXT NOT NULL,
    "channel" "channel",
    "externalMediaId" TEXT,
    "url" TEXT,
    "storageKey" TEXT,
    "mimeType" TEXT,
    "fileName" TEXT,
    "sizeBytes" BIGINT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_destinations" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "config" JSONB NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "integration_destinations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "processed_updates" (
    "id" TEXT NOT NULL,
    "channel" "channel" NOT NULL,
    "updateId" TEXT NOT NULL,
    "status" "processed_update_status" NOT NULL DEFAULT 'received',
    "payload" JSONB NOT NULL,
    "errorMessage" TEXT,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "processed_updates_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "channel_users_channel_idx" ON "channel_users"("channel");

-- CreateIndex
CREATE INDEX "channel_users_externalUserId_idx" ON "channel_users"("externalUserId");

-- CreateIndex
CREATE INDEX "channel_users_createdAt_idx" ON "channel_users"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "channel_users_channel_externalUserId_key" ON "channel_users"("channel", "externalUserId");

-- CreateIndex
CREATE INDEX "conversations_channel_idx" ON "conversations"("channel");

-- CreateIndex
CREATE INDEX "conversations_channelUserId_idx" ON "conversations"("channelUserId");

-- CreateIndex
CREATE INDEX "conversations_currentState_idx" ON "conversations"("currentState");

-- CreateIndex
CREATE INDEX "conversations_createdAt_idx" ON "conversations"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "conversations_channel_externalChatId_key" ON "conversations"("channel", "externalChatId");

-- CreateIndex
CREATE INDEX "leads_channel_idx" ON "leads"("channel");

-- CreateIndex
CREATE INDEX "leads_externalUserId_idx" ON "leads"("externalUserId");

-- CreateIndex
CREATE INDEX "leads_status_idx" ON "leads"("status");

-- CreateIndex
CREATE INDEX "leads_createdAt_idx" ON "leads"("createdAt");

-- CreateIndex
CREATE INDEX "leads_type_idx" ON "leads"("type");

-- CreateIndex
CREATE INDEX "leads_channelUserId_idx" ON "leads"("channelUserId");

-- CreateIndex
CREATE INDEX "leads_conversationId_idx" ON "leads"("conversationId");

-- CreateIndex
CREATE INDEX "lead_deliveries_leadId_idx" ON "lead_deliveries"("leadId");

-- CreateIndex
CREATE INDEX "lead_deliveries_destinationId_idx" ON "lead_deliveries"("destinationId");

-- CreateIndex
CREATE INDEX "lead_deliveries_status_idx" ON "lead_deliveries"("status");

-- CreateIndex
CREATE INDEX "lead_deliveries_createdAt_idx" ON "lead_deliveries"("createdAt");

-- CreateIndex
CREATE INDEX "message_logs_channel_idx" ON "message_logs"("channel");

-- CreateIndex
CREATE INDEX "message_logs_externalUserId_idx" ON "message_logs"("externalUserId");

-- CreateIndex
CREATE INDEX "message_logs_externalMessageId_idx" ON "message_logs"("externalMessageId");

-- CreateIndex
CREATE INDEX "message_logs_externalUpdateId_idx" ON "message_logs"("externalUpdateId");

-- CreateIndex
CREATE INDEX "message_logs_conversationId_idx" ON "message_logs"("conversationId");

-- CreateIndex
CREATE INDEX "message_logs_leadId_idx" ON "message_logs"("leadId");

-- CreateIndex
CREATE INDEX "message_logs_createdAt_idx" ON "message_logs"("createdAt");

-- CreateIndex
CREATE INDEX "media_assets_channel_idx" ON "media_assets"("channel");

-- CreateIndex
CREATE INDEX "media_assets_externalMediaId_idx" ON "media_assets"("externalMediaId");

-- CreateIndex
CREATE INDEX "media_assets_createdAt_idx" ON "media_assets"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "media_assets_channel_externalMediaId_key" ON "media_assets"("channel", "externalMediaId");

-- CreateIndex
CREATE INDEX "integration_destinations_isEnabled_idx" ON "integration_destinations"("isEnabled");

-- CreateIndex
CREATE INDEX "integration_destinations_kind_idx" ON "integration_destinations"("kind");

-- CreateIndex
CREATE INDEX "integration_destinations_createdAt_idx" ON "integration_destinations"("createdAt");

-- CreateIndex
CREATE INDEX "processed_updates_channel_idx" ON "processed_updates"("channel");

-- CreateIndex
CREATE INDEX "processed_updates_updateId_idx" ON "processed_updates"("updateId");

-- CreateIndex
CREATE INDEX "processed_updates_status_idx" ON "processed_updates"("status");

-- CreateIndex
CREATE INDEX "processed_updates_createdAt_idx" ON "processed_updates"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "processed_updates_channel_updateId_key" ON "processed_updates"("channel", "updateId");

-- AddForeignKey
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_channelUserId_fkey" FOREIGN KEY ("channelUserId") REFERENCES "channel_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_channelUserId_fkey" FOREIGN KEY ("channelUserId") REFERENCES "channel_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "conversations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_deliveries" ADD CONSTRAINT "lead_deliveries_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_deliveries" ADD CONSTRAINT "lead_deliveries_destinationId_fkey" FOREIGN KEY ("destinationId") REFERENCES "integration_destinations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "message_logs" ADD CONSTRAINT "message_logs_channelUserId_fkey" FOREIGN KEY ("channelUserId") REFERENCES "channel_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "message_logs" ADD CONSTRAINT "message_logs_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "conversations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "message_logs" ADD CONSTRAINT "message_logs_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "leads"("id") ON DELETE SET NULL ON UPDATE CASCADE;

