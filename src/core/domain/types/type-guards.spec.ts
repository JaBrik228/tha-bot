import { isBotResponse } from './bot-response';
import { isChannel } from './channel';
import { isIncomingEvent } from './incoming-event';
import { isUiButton } from './ui-button';
import { isUiMessage } from './ui-message';

describe('core domain type guards', () => {
  it('recognizes supported channels only', () => {
    expect(isChannel('telegram')).toBe(true);
    expect(isChannel('max')).toBe(true);
    expect(isChannel('vk')).toBe(true);
    expect(isChannel('whatsapp')).toBe(false);
  });

  it('recognizes normalized incoming events', () => {
    expect(
      isIncomingEvent({
        id: 'event-1',
        type: 'message.text',
        occurredAt: new Date('2026-04-24T00:00:00.000Z'),
        channel: 'telegram',
        chatId: 'chat-1',
        userId: 'user-1',
        text: 'Hello',
      }),
    ).toBe(true);

    expect(
      isIncomingEvent({
        id: 'event-1',
        type: 'message.text',
        occurredAt: '2026-04-24T00:00:00.000Z',
        channel: 'telegram',
        chatId: 'chat-1',
        userId: 'user-1',
      }),
    ).toBe(false);
  });

  it('recognizes normalized UI buttons and messages', () => {
    const button = {
      id: 'start',
      label: 'Start',
      kind: 'callback',
      value: 'start',
    };

    expect(isUiButton(button)).toBe(true);
    expect(isUiMessage({ kind: 'text', text: 'Choose', buttons: [[button]] })).toBe(
      true,
    );
    expect(
      isUiMessage({
        kind: 'text',
        text: 'Photo caption',
        media: {
          kind: 'photo',
          mediaKey: 'main-menu-photo',
        },
      }),
    ).toBe(true);
    expect(isUiMessage({ kind: 'image', text: 'Choose' })).toBe(false);
    expect(
      isUiMessage({
        kind: 'text',
        text: 'Photo caption',
        media: {
          kind: 'video',
          mediaKey: 'main-menu-photo',
        },
      }),
    ).toBe(false);
    expect(
      isUiMessage({
        kind: 'text',
        text: 'Photo caption',
        media: {
          kind: 'photo',
          mediaKey: '   ',
        },
      }),
    ).toBe(false);
    expect(
      isUiMessage({
        kind: 'text',
        text: 'Photo caption',
        media: {
          mediaKey: 'main-menu-photo',
        },
      }),
    ).toBe(false);
  });

  it('recognizes normalized bot responses', () => {
    expect(
      isBotResponse({
        messages: [{ kind: 'text', text: 'Hello' }],
      }),
    ).toBe(true);

    expect(
      isBotResponse({
        messages: [{ kind: 'text', text: 123 }],
      }),
    ).toBe(false);
  });
});
