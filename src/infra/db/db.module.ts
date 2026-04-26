import { Global, Module } from '@nestjs/common';

import {
  CONVERSATION_STORE,
  LEAD_STORE,
  PROCESSED_UPDATE_STORE,
} from '@/core/domain';
import { MediaAssetService } from '@/infra/media/media-asset.service';

import { PrismaLeadSink } from './prisma-lead-sink';
import { PrismaService } from './prisma.service';
import { ChannelUsersRepository } from './repositories/channel-users.repository';
import { ConversationsRepository } from './repositories/conversations.repository';
import { IntegrationDestinationRepository } from './repositories/integration-destinations.repository';
import { LeadDeliveriesRepository } from './repositories/lead-deliveries.repository';
import { LeadsRepository } from './repositories/leads.repository';
import { MediaAssetsRepository } from './repositories/media-assets.repository';
import { MessageLogsRepository } from './repositories/message-logs.repository';
import { ProcessedUpdatesRepository } from './repositories/processed-updates.repository';

const repositories = [
  ChannelUsersRepository,
  ConversationsRepository,
  IntegrationDestinationRepository,
  LeadDeliveriesRepository,
  LeadsRepository,
  MediaAssetsRepository,
  MessageLogsRepository,
  ProcessedUpdatesRepository,
];

@Global()
@Module({
  providers: [
    PrismaService,
    ...repositories,
    MediaAssetService,
    PrismaLeadSink,
    {
      provide: LEAD_STORE,
      useExisting: PrismaLeadSink,
    },
    {
      provide: CONVERSATION_STORE,
      useExisting: ConversationsRepository,
    },
    {
      provide: PROCESSED_UPDATE_STORE,
      useExisting: ProcessedUpdatesRepository,
    },
  ],
  exports: [
    PrismaService,
    ...repositories,
    MediaAssetService,
    PrismaLeadSink,
    LEAD_STORE,
    CONVERSATION_STORE,
    PROCESSED_UPDATE_STORE,
  ],
})
export class DbModule {}
