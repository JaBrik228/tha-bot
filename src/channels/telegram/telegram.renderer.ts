import { Injectable } from '@nestjs/common';
import type { InlineKeyboardButton, InlineKeyboardMarkup } from 'grammy/types';

import { BotResponse, ScenarioContext, UiButton, UiMessage } from '@/core/domain';
import {
  MediaAssetService,
  ResolvedMediaAsset,
} from '@/infra/media/media-asset.service';

export type TelegramOutboundMessage =
  | TelegramTextOutboundMessage
  | TelegramMediaOutboundMessage;

export interface TelegramMessageOptions {
  reply_markup?: InlineKeyboardMarkup;
}

export interface TelegramTextOutboundMessage {
  method: 'sendMessage';
  chatId: string;
  text: string;
  options: TelegramMessageOptions;
}

export interface TelegramMediaOutboundMessage {
  method: 'sendPhoto' | 'sendVideo' | 'sendDocument';
  chatId: string;
  media: string;
  caption?: string;
  options: TelegramMessageOptions;
}

@Injectable()
export class TelegramRenderer {
  constructor(private readonly mediaAssetService: MediaAssetService) {}

  async render(
    response: BotResponse,
    context: ScenarioContext,
  ): Promise<TelegramOutboundMessage[]> {
    return Promise.all(
      response.messages.map((message) => this.renderMessage(message, context)),
    );
  }

  private async renderMessage(
    message: UiMessage,
    context: ScenarioContext,
  ): Promise<TelegramOutboundMessage> {
    const options = this.buildOptions(message);
    const mediaKey = this.getMediaKey(message);

    if (!mediaKey) {
      return {
        method: 'sendMessage',
        chatId: context.chatId,
        text: message.text,
        options,
      };
    }

    const asset = await this.mediaAssetService.resolveForChannel(
      mediaKey,
      context.channel,
    );
    const media = this.getMediaReference(asset);

    if (!asset || !media) {
      return {
        method: 'sendMessage',
        chatId: context.chatId,
        text: message.text,
        options,
      };
    }

    return {
      method: this.selectMediaMethod(asset),
      chatId: context.chatId,
      media,
      caption: message.text,
      options,
    };
  }

  private buildOptions(message: UiMessage): TelegramMessageOptions {
    const replyMarkup = this.buildInlineKeyboard(message.buttons);

    return replyMarkup ? { reply_markup: replyMarkup } : {};
  }

  private buildInlineKeyboard(
    buttons: UiMessage['buttons'],
  ): InlineKeyboardMarkup | undefined {
    if (!buttons?.length) {
      return undefined;
    }

    const inlineKeyboard = buttons
      .map((row) => row.map((button) => this.mapButton(button)))
      .filter((row) => row.length > 0);

    return inlineKeyboard.length > 0
      ? { inline_keyboard: inlineKeyboard }
      : undefined;
  }

  private mapButton(button: UiButton): InlineKeyboardButton {
    if (button.kind === 'url') {
      return {
        text: button.label,
        url: button.value,
      };
    }

    return {
      text: button.label,
      callback_data: button.value,
    };
  }

  private getMediaKey(message: UiMessage): string | undefined {
    const mediaKey = message.metadata?.mediaKey;

    return typeof mediaKey === 'string' && mediaKey.trim() !== ''
      ? mediaKey
      : undefined;
  }

  private getMediaReference(asset: ResolvedMediaAsset | null): string | null {
    return asset?.externalMediaId ?? asset?.url ?? null;
  }

  private selectMediaMethod(
    asset: ResolvedMediaAsset,
  ): TelegramMediaOutboundMessage['method'] {
    const mimeType = asset.mimeType?.toLowerCase() ?? '';

    if (mimeType.startsWith('image/') && mimeType !== 'image/gif') {
      return 'sendPhoto';
    }

    if (mimeType.startsWith('video/')) {
      return 'sendVideo';
    }

    return 'sendDocument';
  }
}
