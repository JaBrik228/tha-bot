import { Injectable } from '@nestjs/common';
import { Channel as PrismaChannel, MediaAsset } from '@prisma/client';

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
}

@Injectable()
export class MediaAssetService {
  constructor(private readonly mediaAssetsRepository: MediaAssetsRepository) {}

  async resolveForChannel(
    mediaKey: string,
    channel: Channel,
  ): Promise<ResolvedMediaAsset | null> {
    const asset =
      (await this.mediaAssetsRepository.findById(mediaKey)) ??
      (await this.mediaAssetsRepository.findByStorageKey(mediaKey));

    if (!asset || !this.isUsableForChannel(asset, channel)) {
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
}
