import { Module } from '@nestjs/common';

import { CoreModule } from '@/core/core.module';

import { IncomingUpdateProcessor } from '../incoming-update.processor';
import { TelegramAdapter } from './telegram.adapter';
import { TelegramController } from './telegram.controller';
import { TelegramMapper } from './telegram.mapper';
import { TelegramPollingService } from './telegram-polling.service';
import { TelegramRenderer } from './telegram.renderer';

@Module({
  imports: [CoreModule],
  controllers: [TelegramController],
  providers: [
    IncomingUpdateProcessor,
    TelegramAdapter,
    TelegramMapper,
    TelegramRenderer,
    TelegramPollingService,
  ],
  exports: [TelegramAdapter],
})
export class TelegramModule {}
