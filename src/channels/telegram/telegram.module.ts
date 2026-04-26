import { Module } from '@nestjs/common';

import { CoreModule } from '@/core/core.module';

import { TelegramAdapter } from './telegram.adapter';
import { TelegramController } from './telegram.controller';
import { TelegramLeadSink } from './telegram-lead.sink';
import { TelegramMapper } from './telegram.mapper';
import { TelegramRenderer } from './telegram.renderer';

@Module({
  imports: [CoreModule],
  controllers: [TelegramController],
  providers: [TelegramAdapter, TelegramMapper, TelegramRenderer, TelegramLeadSink],
  exports: [TelegramAdapter, TelegramLeadSink],
})
export class TelegramModule {}
