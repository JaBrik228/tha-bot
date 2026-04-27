import { Injectable } from '@nestjs/common';
import { InputFile } from 'grammy';
import type { InlineKeyboardButton, InlineKeyboardMarkup } from 'grammy/types';

import {
  BotResponse,
  getUiMessageMediaKey,
  ScenarioContext,
  UiButton,
  UiMessage,
} from '@/core/domain';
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
  media: string | InputFile;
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
    const mediaKey = getUiMessageMediaKey(message);

    if (!mediaKey) {
      return {
        method: 'sendMessage',
        chatId: context.chatId,
        text: message.text,
        options,
      };
    }

    const asset = await this.resolvePhotoAsset(mediaKey, context);

    if (!asset) {
      return {
        method: 'sendMessage',
        chatId: context.chatId,
        text: message.text,
        options,
      };
    }

    return {
      method: 'sendPhoto',
      chatId: context.chatId,
      media: asset.media,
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

  private getMediaReference(
    asset: ResolvedMediaAsset | null,
  ): string | InputFile | null {
    if (!asset) {
      return null;
    }

    if (asset.externalMediaId) {
      return asset.externalMediaId;
    }

    if (asset.localPath) {
      return new InputFile(asset.localPath, asset.fileName);
    }

    return asset.url ?? null;
  }

  private async resolvePhotoAsset(
    mediaKey: string,
    context: ScenarioContext,
  ): Promise<{ media: string | InputFile } | null> {
    const asset = await this.mediaAssetService.resolveForChannel(
      mediaKey,
      context.channel,
    );

    if (!asset || !this.isPhotoAsset(asset)) {
      return null;
    }

    const media = this.getMediaReference(asset);

    return media ? { media } : null;
  }

  private isPhotoAsset(asset: ResolvedMediaAsset): boolean {
    const mimeType = asset.mimeType?.toLowerCase() ?? '';

    return mimeType === '' || mimeType.startsWith('image/');
  }
}
