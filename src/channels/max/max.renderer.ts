import { Injectable } from '@nestjs/common';
import {
  AudioAttachment,
  FileAttachment,
  ImageAttachment,
  Keyboard,
  ShareAttachment,
  VideoAttachment,
} from '@maxhub/max-bot-api';
import type { AttachmentRequest, Button } from '@maxhub/max-bot-api/types';

import {
  BotResponse,
  ScenarioContext,
  UiButton,
  UiMessage,
} from '@/core/domain';
import {
  MediaAssetService,
  ResolvedMediaAsset,
} from '@/infra/media/media-asset.service';

export interface MaxTarget {
  kind: 'chat' | 'user';
  id: number;
}

export interface MaxMessageOptions {
  attachments?: AttachmentRequest[];
  disable_link_preview?: boolean;
  notify?: boolean;
  format?: 'markdown' | 'html';
}

export interface MaxOutboundMessage {
  chatId: string;
  target: MaxTarget;
  text: string;
  options: MaxMessageOptions;
}

@Injectable()
export class MaxRenderer {
  constructor(private readonly mediaAssetService: MediaAssetService) {}

  async render(
    response: BotResponse,
    context: ScenarioContext,
  ): Promise<MaxOutboundMessage[]> {
    return Promise.all(
      response.messages.map((message) => this.renderMessage(message, context)),
    );
  }

  private async renderMessage(
    message: UiMessage,
    context: ScenarioContext,
  ): Promise<MaxOutboundMessage> {
    const attachments = await this.buildAttachments(message, context);

    return {
      chatId: context.chatId,
      target: this.parseTarget(context.chatId),
      text: message.text,
      options: attachments.length > 0 ? { attachments } : {},
    };
  }

  private async buildAttachments(
    message: UiMessage,
    context: ScenarioContext,
  ): Promise<AttachmentRequest[]> {
    const attachments: AttachmentRequest[] = [];
    const mediaAttachment = await this.buildMediaAttachment(message, context);
    const keyboardAttachment = this.buildKeyboardAttachment(message.buttons);

    if (mediaAttachment) {
      attachments.push(mediaAttachment);
    }

    if (keyboardAttachment) {
      attachments.push(keyboardAttachment);
    }

    return attachments;
  }

  private async buildMediaAttachment(
    message: UiMessage,
    context: ScenarioContext,
  ): Promise<AttachmentRequest | null> {
    const mediaKey = this.getMediaKey(message);

    if (!mediaKey) {
      return null;
    }

    const asset = await this.mediaAssetService.resolveForChannel(
      mediaKey,
      context.channel,
    );

    return asset ? this.toAttachment(asset) : null;
  }

  private buildKeyboardAttachment(
    buttons: UiMessage['buttons'],
  ): AttachmentRequest | null {
    if (!buttons?.length) {
      return null;
    }

    const mappedButtons = buttons
      .map((row) => row.map((button) => this.mapButton(button)))
      .filter((row) => row.length > 0);

    return mappedButtons.length > 0
      ? Keyboard.inlineKeyboard(mappedButtons)
      : null;
  }

  private mapButton(button: UiButton): Button {
    if (button.kind === 'url') {
      return Keyboard.button.link(button.label, button.value);
    }

    return Keyboard.button.callback(button.label, button.value);
  }

  private toAttachment(asset: ResolvedMediaAsset): AttachmentRequest | null {
    const mimeType = asset.mimeType?.toLowerCase() ?? '';
    const token = asset.externalMediaId;

    if (mimeType.startsWith('image/')) {
      if (token) {
        return new ImageAttachment({ token }).toJson();
      }

      return asset.url
        ? new ImageAttachment({ url: asset.url }).toJson()
        : null;
    }

    if (mimeType.startsWith('video/') && token) {
      return new VideoAttachment({ token }).toJson();
    }

    if (mimeType.startsWith('audio/') && token) {
      return new AudioAttachment({ token }).toJson();
    }

    if (token) {
      return new FileAttachment({ token }).toJson();
    }

    return asset.url ? new ShareAttachment({ url: asset.url }).toJson() : null;
  }

  private parseTarget(chatId: string): MaxTarget {
    if (chatId.startsWith('user:')) {
      return {
        kind: 'user',
        id: this.parseNumericId(chatId.slice('user:'.length)),
      };
    }

    if (chatId.startsWith('chat:')) {
      return {
        kind: 'chat',
        id: this.parseNumericId(chatId.slice('chat:'.length)),
      };
    }

    return {
      kind: 'chat',
      id: this.parseNumericId(chatId),
    };
  }

  private parseNumericId(value: string): number {
    const id = Number(value);

    if (!Number.isFinite(id)) {
      throw new Error(`Invalid MAX target id: ${value}`);
    }

    return id;
  }

  private getMediaKey(message: UiMessage): string | undefined {
    const mediaKey = message.metadata?.mediaKey;

    return typeof mediaKey === 'string' && mediaKey.trim() !== ''
      ? mediaKey
      : undefined;
  }
}
