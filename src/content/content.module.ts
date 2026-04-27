import { Global, Module } from '@nestjs/common';

import { CONTENT_PROVIDER } from '@/core/domain/ports/content-provider';

import { ContentAssetsController } from './content-assets.controller';
import { StaticContentProvider } from './static-content.provider';

@Global()
@Module({
  controllers: [ContentAssetsController],
  providers: [
    StaticContentProvider,
    {
      provide: CONTENT_PROVIDER,
      useExisting: StaticContentProvider,
    },
  ],
  exports: [StaticContentProvider, CONTENT_PROVIDER],
})
export class ContentModule {}
