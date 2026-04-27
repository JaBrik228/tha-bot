import { BullModule } from '@nestjs/bullmq';
import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { MaxLeadSink } from '@/channels/max/max-lead.sink';
import { TelegramLeadSink } from '@/channels/telegram/telegram-lead.sink';
import { LEAD_DELIVERY_QUEUE } from '@/core/domain';
import { AppConfig } from '../../config/configuration';
import { DbModule } from '../db/db.module';
import { BullMqLeadDeliveryQueue } from './lead-delivery-queue.producer';
import { LEAD_DELIVERY_QUEUE_NAME } from './lead-delivery-queue.constants';
import { LeadDeliveryRecoveryService } from './lead-delivery-recovery.service';
import { LeadDeliveryJob } from './lead-delivery.job';
import { LeadDispatcherService } from './lead-dispatcher.service';
import { LeadSinkRegistry } from './lead-sink.registry';
import { NoopLeadSink } from './noop-lead-sink';
import { WebhookLeadSink } from './webhook-lead-sink';

@Global()
@Module({
  imports: [
    DbModule,
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>) => {
        const redis = config.get('redis', { infer: true });
        const bullmq = config.get('bullmq', { infer: true });

        return {
          prefix: bullmq.prefix,
          connection: {
            host: redis.host,
            port: redis.port,
            password: redis.password,
            db: redis.db,
            maxRetriesPerRequest: null,
          },
        };
      },
    }),
    BullModule.registerQueue({
      name: LEAD_DELIVERY_QUEUE_NAME,
    }),
  ],
  providers: [
    BullMqLeadDeliveryQueue,
    LeadDeliveryRecoveryService,
    LeadDeliveryJob,
    LeadDispatcherService,
    LeadSinkRegistry,
    MaxLeadSink,
    NoopLeadSink,
    TelegramLeadSink,
    WebhookLeadSink,
    {
      provide: LEAD_DELIVERY_QUEUE,
      useExisting: BullMqLeadDeliveryQueue,
    },
  ],
  exports: [BullModule, LEAD_DELIVERY_QUEUE],
})
export class QueueModule {}
