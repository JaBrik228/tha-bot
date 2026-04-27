import { MaxRenderer } from '@/channels/max/max.renderer';
import { MediaAssetService } from '@/infra/media/media-asset.service';

describe('MaxRenderer', () => {
  const mediaAssetService = {
    resolveForChannel: jest.fn(),
  };

  const renderer = new MaxRenderer(
    mediaAssetService as unknown as MediaAssetService,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders UiMessage buttons and media into MAX attachments', async () => {
    mediaAssetService.resolveForChannel.mockResolvedValue({
      id: 'asset-1',
      externalMediaId: 'max-token-1',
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
        channel: 'max',
        chatId: '100',
        userId: '42',
        correlationId: 'corr-1',
        now: new Date('2026-01-01T00:00:00.000Z'),
        currentState: 'idle',
      },
    );

    expect(mediaAssetService.resolveForChannel).toHaveBeenCalledWith(
      'asset-1',
      'max',
    );
    expect(message).toBeDefined();
    expect(message!).toMatchObject({
      chatId: '100',
      target: {
        kind: 'chat',
        id: 100,
      },
      text: 'Choose',
      options: {
        attachments: [
          {
            type: 'image',
            payload: {
              token: 'max-token-1',
            },
          },
          {
            type: 'inline_keyboard',
            payload: {
              buttons: [
                [
                  {
                    type: 'callback',
                    text: 'Open',
                    payload: 'OPEN_MENU',
                  },
                  {
                    type: 'link',
                    text: 'Site',
                    url: 'https://example.com',
                  },
                ],
              ],
            },
          },
        ],
      },
    });
  });

  it('keeps text and buttons when photo asset cannot be resolved', async () => {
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
        channel: 'max',
        chatId: '100',
        userId: '42',
        correlationId: 'corr-1',
        now: new Date('2026-01-01T00:00:00.000Z'),
        currentState: 'idle',
      },
    );

    expect(mediaAssetService.resolveForChannel).toHaveBeenCalledWith(
      'missing-asset',
      'max',
    );
    expect(message).toBeDefined();
    expect(message!).toMatchObject({
      chatId: '100',
      text: 'Choose',
      options: {
        attachments: [
          {
            type: 'inline_keyboard',
            payload: {
              buttons: [
                [
                  {
                    type: 'callback',
                    text: 'Open',
                    payload: 'OPEN_MENU',
                  },
                ],
              ],
            },
          },
        ],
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
        channel: 'max',
        chatId: '100',
        userId: '42',
        correlationId: 'corr-1',
        now: new Date('2026-01-01T00:00:00.000Z'),
        currentState: 'idle',
      },
    );

    expect(message).toMatchObject({
      options: {
        attachments: [
          {
            type: 'image',
            payload: {
              url: 'https://example.com/photo.jpg',
            },
          },
        ],
      },
    });
  });

  it('keeps text and buttons when resolved asset is not an image', async () => {
    mediaAssetService.resolveForChannel.mockResolvedValue({
      id: 'asset-1',
      externalMediaId: 'max-token-1',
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
        channel: 'max',
        chatId: '100',
        userId: '42',
        correlationId: 'corr-1',
        now: new Date('2026-01-01T00:00:00.000Z'),
        currentState: 'idle',
      },
    );

    expect(message).toBeDefined();
    expect(message!.options.attachments).toEqual([
      {
        type: 'inline_keyboard',
        payload: {
          buttons: [
            [
              {
                type: 'callback',
                text: 'Open',
                payload: 'OPEN_MENU',
              },
            ],
          ],
        },
      },
    ]);
  });
});
