import { Module } from '@nestjs/common';

import { CoreModule } from '@/core/core.module';

import { IncomingUpdateProcessor } from '../incoming-update.processor';
import { MaxAdapter } from './max.adapter';
import { MaxController } from './max.controller';
import { MaxMapper } from './max.mapper';
import { MaxRenderer } from './max.renderer';

@Module({
  imports: [CoreModule],
  controllers: [MaxController],
  providers: [IncomingUpdateProcessor, MaxAdapter, MaxMapper, MaxRenderer],
  exports: [MaxAdapter],
})
export class MaxModule {}
