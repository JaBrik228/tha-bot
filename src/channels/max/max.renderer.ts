import { Injectable } from '@nestjs/common';
import { ImageAttachment, Keyboard } from '@maxhub/max-bot-api';
import type { AttachmentRequest, Button } from '@maxhub/max-bot-api/types';

import {
  BotResponse,
  CONTENT_IDS,
  getUiMessageMediaKey,
  ScenarioContext,
  UiButton,
  UiMessage,
} from '@/core/domain';
import {
  MediaAssetService,
  ResolvedMediaAsset,
} from '@/infra/media/media-asset.service';

import { MAX_GET_MY_ID_ACTION } from './max.constants';
import { MaxTarget, parseMaxTargetFromChatId } from './max-target';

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
      target: parseMaxTargetFromChatId(context.chatId),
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
    const keyboardAttachment = this.buildKeyboardAttachment(message);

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
    const mediaKey = getUiMessageMediaKey(message);

    if (!mediaKey) {
      return null;
    }

    const asset = await this.mediaAssetService.resolveForChannel(
      mediaKey,
      context.channel,
    );

    return asset ? this.toImageAttachment(asset) : null;
  }

  private buildKeyboardAttachment(
    message: UiMessage,
  ): AttachmentRequest | null {
    const buttons = this.withTemporaryUserIdButton(message);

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

  private withTemporaryUserIdButton(message: UiMessage): UiButton[][] {
    const buttons = message.buttons ?? [];

    if (message.metadata?.screenId !== CONTENT_IDS.mainMenuScreen) {
      return buttons;
    }

    return [
      ...buttons,
      [
        {
          id: 'max.get_my_id',
          label: 'Узнать мой ID',
          kind: 'callback',
          value: MAX_GET_MY_ID_ACTION,
        },
      ],
    ];
  }

  private toImageAttachment(
    asset: ResolvedMediaAsset,
  ): AttachmentRequest | null {
    const mimeType = asset.mimeType?.toLowerCase() ?? '';
    const token = asset.externalMediaId;

    if (mimeType !== '' && !mimeType.startsWith('image/')) {
      return null;
    }

    if (token) {
      return new ImageAttachment({ token }).toJson();
    }

    return asset.url ? new ImageAttachment({ url: asset.url }).toJson() : null;
  }
}
