import { Injectable } from '@nestjs/common';
import { Channel, MediaAsset, Prisma } from '@prisma/client';

import { PrismaService } from '../prisma.service';

@Injectable()
export class MediaAssetsRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: Prisma.MediaAssetCreateInput): Promise<MediaAsset> {
    return this.prisma.mediaAsset.create({ data });
  }

  findById(id: string): Promise<MediaAsset | null> {
    return this.prisma.mediaAsset.findUnique({ where: { id } });
  }

  findByExternalMedia(
    channel: Channel,
    externalMediaId: string,
  ): Promise<MediaAsset | null> {
    return this.prisma.mediaAsset.findUnique({
      where: { channel_externalMediaId: { channel, externalMediaId } },
    });
  }

  findByStorageKey(storageKey: string): Promise<MediaAsset | null> {
    return this.prisma.mediaAsset.findFirst({ where: { storageKey } });
  }
}
