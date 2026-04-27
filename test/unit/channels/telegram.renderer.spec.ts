import { TelegramRenderer } from '@/channels/telegram/telegram.renderer';
import { MediaAssetService } from '@/infra/media/media-asset.service';
import { InputFile } from 'grammy';

describe('TelegramRenderer', () => {
  const mediaAssetService = {
    resolveForChannel: jest.fn(),
  };

  const renderer = new TelegramRenderer(
    mediaAssetService as unknown as MediaAssetService,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders UiMessage photo into Telegram sendPhoto with caption and buttons', async () => {
    mediaAssetService.resolveForChannel.mockResolvedValue({
      id: 'asset-1',
      externalMediaId: 'telegram-file-id-1',
      mimeType: 'image/png',
    });

    const [message] = await renderer.render(
      {
        messages: [
          {
            kind: 'text',
            text: 'Choose',
            media: {
              kind: 'photo',
              mediaKey: 'asset-1',
            },
            buttons: [
              [
                {
                  id: 'open',
                  label: 'Open',
                  kind: 'callback',
                  value: 'OPEN_MENU',
                },
                {
                  id: 'site',
                  label: 'Site',
                  kind: 'url',
                  value: 'https://example.com',
                },
              ],
            ],
          },
        ],
      },
      {
        channel: 'telegram',
        chatId: '100',
        userId: '42',
        correlationId: 'corr-1',
        now: new Date('2026-01-01T00:00:00.000Z'),
        currentState: 'idle',
      },
    );

    expect(mediaAssetService.resolveForChannel).toHaveBeenCalledWith(
      'asset-1',
      'telegram',
    );
    expect(message).toEqual({
      method: 'sendPhoto',
      chatId: '100',
      media: 'telegram-file-id-1',
      caption: 'Choose',
      options: {
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: 'Open',
                callback_data: 'OPEN_MENU',
              },
              {
                text: 'Site',
                url: 'https://example.com',
              },
            ],
          ],
        },
      },
    });
  });

  it('falls back to sendMessage when photo asset cannot be resolved', async () => {
    mediaAssetService.resolveForChannel.mockResolvedValue(null);

    const [message] = await renderer.render(
      {
        messages: [
          {
            kind: 'text',
            text: 'Choose',
            media: {
              kind: 'photo',
              mediaKey: 'missing-asset',
            },
            buttons: [
              [
                {
                  id: 'open',
                  label: 'Open',
                  kind: 'callback',
                  value: 'OPEN_MENU',
                },
              ],
            ],
          },
        ],
      },
      {
        channel: 'telegram',
        chatId: '100',
        userId: '42',
        correlationId: 'corr-1',
        now: new Date('2026-01-01T00:00:00.000Z'),
        currentState: 'idle',
      },
    );

    expect(mediaAssetService.resolveForChannel).toHaveBeenCalledWith(
      'missing-asset',
      'telegram',
    );
    expect(message).toEqual({
      method: 'sendMessage',
      chatId: '100',
      text: 'Choose',
      options: {
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: 'Open',
                callback_data: 'OPEN_MENU',
              },
            ],
          ],
        },
      },
    });
  });

  it('trusts UiMessage photo intent when resolved asset has no mime type', async () => {
    mediaAssetService.resolveForChannel.mockResolvedValue({
      id: 'asset-1',
      url: 'https://example.com/photo.jpg',
    });

    const [message] = await renderer.render(
      {
        messages: [
          {
            kind: 'text',
            text: 'Choose',
            media: {
              kind: 'photo',
              mediaKey: 'asset-1',
            },
          },
        ],
      },
      {
        channel: 'telegram',
        chatId: '100',
        userId: '42',
        correlationId: 'corr-1',
        now: new Date('2026-01-01T00:00:00.000Z'),
        currentState: 'idle',
      },
    );

    expect(message).toMatchObject({
      method: 'sendPhoto',
      media: 'https://example.com/photo.jpg',
    });
  });

  it('uploads resolved local photo assets as Telegram input files', async () => {
    mediaAssetService.resolveForChannel.mockResolvedValue({
      id: 'asset-1',
      localPath: '/app/dist/src/content/assets/general.png',
      fileName: 'general.png',
      mimeType: 'image/png',
    });

    const [message] = await renderer.render(
      {
        messages: [
          {
            kind: 'text',
            text: 'Choose',
            media: {
              kind: 'photo',
              mediaKey: 'asset-1',
            },
          },
        ],
      },
      {
        channel: 'telegram',
        chatId: '100',
        userId: '42',
        correlationId: 'corr-1',
        now: new Date('2026-01-01T00:00:00.000Z'),
        currentState: 'idle',
      },
    );

    expect(message).toMatchObject({
      method: 'sendPhoto',
      caption: 'Choose',
    });
    expect(message?.method === 'sendPhoto' ? message.media : undefined).toBeInstanceOf(
      InputFile,
    );
  });

  it('falls back to sendMessage when resolved asset is not an image', async () => {
    mediaAssetService.resolveForChannel.mockResolvedValue({
      id: 'asset-1',
      externalMediaId: 'telegram-file-id-1',
      mimeType: 'video/mp4',
    });

    const [message] = await renderer.render(
      {
        messages: [
          {
            kind: 'text',
            text: 'Choose',
            media: {
              kind: 'photo',
              mediaKey: 'asset-1',
            },
          },
        ],
      },
      {
        channel: 'telegram',
        chatId: '100',
        userId: '42',
        correlationId: 'corr-1',
        now: new Date('2026-01-01T00:00:00.000Z'),
        currentState: 'idle',
      },
    );

    expect(message).toEqual({
      method: 'sendMessage',
      chatId: '100',
      text: 'Choose',
      options: {},
    });
  });
});
