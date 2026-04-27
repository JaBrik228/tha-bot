import { createReadStream, existsSync } from 'node:fs';
import { join } from 'node:path';

import {
  Controller,
  Get,
  NotFoundException,
  Param,
  StreamableFile,
  VERSION_NEUTRAL,
  Version,
} from '@nestjs/common';

import { getBuiltinContentMediaAsset } from './media';

const ASSETS_DIR = join(__dirname, 'assets');

@Controller('content-assets')
export class ContentAssetsController {
  @Get(':assetName')
  @Version(VERSION_NEUTRAL)
  getAsset(@Param('assetName') assetName: string): StreamableFile {
    const asset = getBuiltinContentMediaAsset(assetName);

    if (!asset) {
      throw new NotFoundException(`Content asset "${assetName}" not found.`);
    }

    const filePath = join(ASSETS_DIR, asset.fileName);

    if (!existsSync(filePath)) {
      throw new NotFoundException(
        `Content asset file "${asset.fileName}" not found.`,
      );
    }

    return new StreamableFile(createReadStream(filePath), {
      type: asset.mimeType,
    });
  }
}
