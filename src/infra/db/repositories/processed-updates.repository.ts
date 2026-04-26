import { Injectable } from '@nestjs/common';
import {
  Prisma,
  ProcessedUpdate,
  ProcessedUpdateStatus,
} from '@prisma/client';

import { Channel, ProcessedUpdateStore } from '@/core/domain';

import { PrismaService } from '../prisma.service';
import { toPrismaChannel } from '../prisma-channel.mapper';

const RECEIVED_RETRY_AFTER_MS = 5 * 60 * 1000;

@Injectable()
export class ProcessedUpdatesRepository implements ProcessedUpdateStore {
  constructor(private readonly prisma: PrismaService) {}

  create(data: Prisma.ProcessedUpdateCreateInput): Promise<ProcessedUpdate> {
    return this.prisma.processedUpdate.create({ data });
  }

  async createReceived(
    channel: Channel,
    updateId: string,
    payload: Record<string, unknown>,
  ): Promise<boolean> {
    const now = new Date();

    try {
      await this.prisma.processedUpdate.create({
        data: {
          channel: toPrismaChannel(channel),
          updateId,
          payload: payload as Prisma.InputJsonObject,
          receivedAt: now,
        },
      });

      return true;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        return (await this.tryClaimExisting(channel, updateId, payload, now)) !== null;
      }

      throw error;
    }
  }

  findByUpdate(
    channel: Channel,
    updateId: string,
  ): Promise<ProcessedUpdate | null> {
    return this.prisma.processedUpdate.findUnique({
      where: {
        channel_updateId: {
          channel: toPrismaChannel(channel),
          updateId,
        },
      },
    });
  }

  async markProcessed(channel: Channel, updateId: string): Promise<void> {
    await this.prisma.processedUpdate.update({
      where: {
        channel_updateId: {
          channel: toPrismaChannel(channel),
          updateId,
        },
      },
      data: {
        status: ProcessedUpdateStatus.PROCESSED,
        processedAt: new Date(),
      },
    });
  }

  async markFailed(
    channel: Channel,
    updateId: string,
    errorMessage: string,
  ): Promise<void> {
    await this.prisma.processedUpdate.update({
      where: {
        channel_updateId: {
          channel: toPrismaChannel(channel),
          updateId,
        },
      },
      data: {
        status: ProcessedUpdateStatus.FAILED,
        errorMessage,
        processedAt: new Date(),
      },
    });
  }

  private async tryClaimExisting(
    channel: Channel,
    updateId: string,
    payload: Record<string, unknown>,
    now: Date,
  ): Promise<ProcessedUpdate | null> {
    const prismaChannel = toPrismaChannel(channel);
    const existing = await this.findByUpdate(channel, updateId);

    if (!existing || existing.status === ProcessedUpdateStatus.PROCESSED) {
      return null;
    }

    const statusFilter =
      existing.status === ProcessedUpdateStatus.FAILED
        ? ProcessedUpdateStatus.FAILED
        : ProcessedUpdateStatus.RECEIVED;
    const staleReceivedBefore = new Date(
      now.getTime() - RECEIVED_RETRY_AFTER_MS,
    );

    const result = await this.prisma.processedUpdate.updateMany({
      where: {
        channel: prismaChannel,
        updateId,
        status: statusFilter,
        ...(statusFilter === ProcessedUpdateStatus.RECEIVED
          ? { receivedAt: { lt: staleReceivedBefore } }
          : {}),
      },
      data: {
        status: ProcessedUpdateStatus.RECEIVED,
        payload: payload as Prisma.InputJsonObject,
        errorMessage: null,
        receivedAt: now,
        processedAt: null,
      },
    });

    if (result.count === 0) {
      return null;
    }

    return this.findByUpdate(channel, updateId);
  }
}
