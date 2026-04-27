import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Channel as PrismaChannel, MediaAsset } from '@prisma/client';
import { join } from 'node:path';

import { AppConfig } from '@/config/configuration';
import { getBuiltinContentMediaAsset } from '@/content/media';
import { Channel } from '@/core/domain';
import { toPrismaChannel } from '@/infra/db/prisma-channel.mapper';
import { MediaAssetsRepository } from '@/infra/db/repositories';

export interface ResolvedMediaAsset {
  id: string;
  channel?: Channel;
  externalMediaId?: string;
  url?: string;
  storageKey?: string;
  mimeType?: string;
  fileName?: string;
  localPath?: string;
}

@Injectable()
export class MediaAssetService {
  constructor(
    private readonly mediaAssetsRepository: MediaAssetsRepository,
    private readonly configService: ConfigService<AppConfig, true>,
  ) {}

  async resolveForChannel(
    mediaKey: string,
    channel: Channel,
  ): Promise<ResolvedMediaAsset | null> {
    const builtinAsset = this.resolveBuiltinAsset(mediaKey);

    if (builtinAsset) {
      return builtinAsset;
    }

    const asset =
      (await this.mediaAssetsRepository.findById(mediaKey)) ??
      (await this.mediaAssetsRepository.findByStorageKey(mediaKey));

    if (!asset) {
      return null;
    }

    if (!this.isUsableForChannel(asset, channel)) {
      return null;
    }

    return this.toResolvedMediaAsset(asset);
  }

  private isUsableForChannel(asset: MediaAsset, channel: Channel): boolean {
    return asset.channel === null || asset.channel === toPrismaChannel(channel);
  }

  private toResolvedMediaAsset(asset: MediaAsset): ResolvedMediaAsset {
    return {
      id: asset.id,
      channel: this.toCoreChannel(asset.channel),
      externalMediaId: asset.externalMediaId ?? undefined,
      url: asset.url ?? undefined,
      storageKey: asset.storageKey ?? undefined,
      mimeType: asset.mimeType ?? undefined,
      fileName: asset.fileName ?? undefined,
    };
  }

  private toCoreChannel(channel: PrismaChannel | null): Channel | undefined {
    if (channel === null) {
      return undefined;
    }

    if (channel === PrismaChannel.TELEGRAM) {
      return 'telegram';
    }

    if (channel === PrismaChannel.MAX) {
      return 'max';
    }

    return 'vk';
  }

  private resolveBuiltinAsset(mediaKey: string): ResolvedMediaAsset | null {
    const asset = getBuiltinContentMediaAsset(mediaKey);

    if (!asset) {
      return null;
    }

    const publicBaseUrl = this.configService.get('http.publicBaseUrl', {
      infer: true,
    });

    return {
      id: asset.key,
      url: `${publicBaseUrl.replace(/\/$/, '')}/content-assets/${encodeURIComponent(asset.fileName)}`,
      storageKey: asset.key,
      mimeType: asset.mimeType,
      fileName: asset.fileName,
      localPath: join(
        __dirname,
        '..',
        '..',
        'content',
        'assets',
        asset.fileName,
      ),
    };
  }
}
