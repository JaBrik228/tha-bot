import { TelegramLeadSink } from '@/channels/telegram/telegram-lead.sink';
import { Lead } from '@/core/domain';

const lead: Lead = {
  id: 'lead-1',
  type: 'feedback',
  status: 'new',
  channel: 'telegram',
  externalUserId: 'user-1',
  username: 'guest_user',
  payload: {
    feedbackText: 'Loved the lunch menu',
  },
  metadata: {
    correlationId: 'correlation-1',
  },
  createdAt: new Date('2026-04-24T12:00:00.000Z'),
  updatedAt: new Date('2026-04-24T12:00:00.000Z'),
};

const destination = {
  id: 'destination-1',
  kind: 'telegram',
  name: 'Telegram managers',
  config: {
    chatId: '100',
  },
};

const context = {
  eventType: 'feedback_created',
  attempt: 2,
  jobId: 'job-1',
};

describe('TelegramLeadSink', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('sends a formatted manager message to a Telegram chat destination', async () => {
    const sendMessage = jest.fn().mockResolvedValue({
      message_id: 123,
    });
    const sink = createSinkWithBot({
      api: {
        sendMessage,
      },
    });

    const result = await sink.deliver(lead, destination, context);

    expect(sendMessage).toHaveBeenCalledWith(
      '100',
      expect.stringContaining('New feedback lead'),
      { disable_notification: false },
    );
    expect(sendMessage).toHaveBeenCalledWith(
      '100',
      expect.stringContaining('Message: Loved the lunch menu'),
      { disable_notification: false },
    );
    expect(result).toMatchObject({
      channel: 'telegram',
      chatId: '100',
      destinationId: destination.id,
      destinationKind: 'telegram',
      status: 'sent',
      messageIds: ['123'],
      correlationId: 'correlation-1',
      responseData: {
        messageId: 123,
        eventType: 'feedback_created',
        attempt: 2,
      },
    });
  });

  it('returns a failed result when chat id is missing', async () => {
    const sink = createSink('token');

    const result = await sink.deliver(
      lead,
      {
        ...destination,
        config: {},
      },
      context,
    );

    expect(result).toMatchObject({
      channel: 'telegram',
      destinationId: destination.id,
      destinationKind: 'telegram',
      status: 'failed',
      messageIds: [],
      error: {
        code: 'TELEGRAM_CHAT_ID_MISSING',
      },
      correlationId: 'correlation-1',
    });
  });
});

function createSinkWithBot(bot: unknown): TelegramLeadSink {
  const sink = createSink('');

  Object.defineProperty(sink, 'defaultBot', {
    value: bot,
  });

  return sink;
}

function createSink(token: string): TelegramLeadSink {
  return new TelegramLeadSink({
    get: jest.fn().mockReturnValue(token),
  } as never);
}
