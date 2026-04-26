import { Injectable } from '@nestjs/common';
import { Conversation, Prisma } from '@prisma/client';

import { isRecord } from '@/common/type-guards';
import {
  Channel,
  ConversationInitialState,
  ConversationSnapshot,
  ConversationStore,
  ConversationTransition,
} from '@/core/domain';

import { PrismaService } from '../prisma.service';
import { toCoreChannel, toPrismaChannel } from '../prisma-channel.mapper';

@Injectable()
export class ConversationsRepository implements ConversationStore {
  constructor(private readonly prisma: PrismaService) {}

  create(data: Prisma.ConversationCreateInput): Promise<Conversation> {
    return this.prisma.conversation.create({ data });
  }

  findById(id: string): Promise<Conversation | null> {
    return this.prisma.conversation.findUnique({ where: { id } });
  }

  findByExternalChat(
    channel: Channel,
    externalChatId: string,
  ): Promise<Conversation | null> {
    return this.prisma.conversation.findUnique({
      where: {
        channel_externalChatId: {
          channel: toPrismaChannel(channel),
          externalChatId,
        },
      },
    });
  }

  async loadCurrent(
    channel: Channel,
    externalChatId: string,
    initialState: ConversationInitialState,
  ): Promise<ConversationSnapshot> {
    const conversation = await this.upsertByExternalChat(
      channel,
      externalChatId,
      {
        currentState: initialState.currentState,
        stateData: initialState.stateData as Prisma.InputJsonObject,
      },
    );

    return this.toSnapshot(conversation);
  }

  async saveTransition(
    conversationId: string,
    transition: ConversationTransition,
  ): Promise<ConversationSnapshot> {
    const conversation = await this.updateState(
      conversationId,
      transition.state,
      transition.stateData ?? {},
    );

    return this.toSnapshot(conversation);
  }

  upsertByExternalChat(
    channel: Channel,
    externalChatId: string,
    data: Omit<
      Prisma.ConversationUncheckedCreateInput,
      'channel' | 'externalChatId'
    >,
  ): Promise<Conversation> {
    return this.prisma.conversation.upsert({
      where: {
        channel_externalChatId: {
          channel: toPrismaChannel(channel),
          externalChatId,
        },
      },
      create: {
        ...data,
        channel: toPrismaChannel(channel),
        externalChatId,
      },
      update: {},
    });
  }

  updateState(
    id: string,
    currentState: string,
    stateData: Record<string, unknown>,
  ): Promise<Conversation> {
    return this.prisma.conversation.update({
      where: { id },
      data: { currentState, stateData: stateData as Prisma.InputJsonObject },
    });
  }

  private toSnapshot(conversation: Conversation): ConversationSnapshot {
    return {
      id: conversation.id,
      channel: toCoreChannel(conversation.channel),
      chatId: conversation.externalChatId,
      currentState: conversation.currentState,
      stateData: this.toStateData(conversation.stateData),
    };
  }

  private toStateData(value: unknown): Readonly<Record<string, unknown>> {
    if (!isRecord(value)) {
      return {};
    }

    return value;
  }
}
