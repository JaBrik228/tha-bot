import { MaxLeadSink } from '@/channels/max/max-lead.sink';
import { Lead } from '@/core/domain';

const lead: Lead = {
  id: 'lead-1',
  type: 'reservation',
  status: 'new',
  channel: 'max',
  externalUserId: 'user-1',
  username: 'guest_user',
  phone: '+15551234567',
  payload: {
    dateTimeRaw: 'tomorrow 19:00',
    guestCount: 4,
  },
  metadata: {
    correlationId: 'correlation-1',
  },
  createdAt: new Date('2026-04-24T12:00:00.000Z'),
  updatedAt: new Date('2026-04-24T12:00:00.000Z'),
};

const destination = {
  id: 'destination-1',
  kind: 'max',
  name: 'MAX managers',
  config: {
    userId: '42',
  },
};

const context = {
  eventType: 'reservation_created',
  attempt: 2,
  jobId: 'job-1',
};

describe('MaxLeadSink', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('sends a formatted manager message to a MAX user destination', async () => {
    const sendMessageToUser = jest.fn().mockResolvedValue({
      body: {
        mid: 'message-1',
      },
    });
    const sink = createSinkWithBot({
      api: {
        sendMessageToUser,
        sendMessageToChat: jest.fn(),
      },
    });

    const result = await sink.deliver(lead, destination, context);

    expect(sendMessageToUser).toHaveBeenCalledWith(
      42,
      expect.stringContaining('New reservation lead'),
      undefined,
    );
    expect(sendMessageToUser).toHaveBeenCalledWith(
      42,
      expect.stringContaining('Guests: 4'),
      undefined,
    );
    expect(result).toMatchObject({
      channel: 'max',
      chatId: 'user:42',
      destinationId: destination.id,
      destinationKind: 'max',
      status: 'sent',
      messageIds: ['message-1'],
      correlationId: 'correlation-1',
      responseData: {
        messageId: 'message-1',
        eventType: 'reservation_created',
        attempt: 2,
        targetKind: 'user',
      },
    });
  });

  it('sends to a MAX chat destination and maps disabled notifications', async () => {
    const sendMessageToChat = jest.fn().mockResolvedValue({
      body: {
        mid: 'message-2',
      },
    });
    const sink = createSinkWithBot({
      api: {
        sendMessageToUser: jest.fn(),
        sendMessageToChat,
      },
    });

    const result = await sink.deliver(
      lead,
      {
        ...destination,
        config: {
          chatId: 'chat:100',
          disableNotification: true,
        },
      },
      context,
    );

    expect(sendMessageToChat).toHaveBeenCalledWith(
      100,
      expect.stringContaining('Date/time: tomorrow 19:00'),
      { notify: false },
    );
    expect(result).toMatchObject({
      channel: 'max',
      chatId: 'chat:100',
      status: 'sent',
      messageIds: ['message-2'],
      responseData: {
        targetKind: 'chat',
      },
    });
  });

  it('returns a failed result when target config is missing', async () => {
    const sink = createSinkWithBot({
      api: {
        sendMessageToUser: jest.fn(),
        sendMessageToChat: jest.fn(),
      },
    });

    const result = await sink.deliver(
      lead,
      {
        ...destination,
        config: {},
      },
      context,
    );

    expect(result).toMatchObject({
      channel: 'max',
      destinationId: destination.id,
      destinationKind: 'max',
      status: 'failed',
      messageIds: [],
      error: {
        code: 'MAX_TARGET_MISSING',
      },
      correlationId: 'correlation-1',
    });
  });

  it('returns a failed result when no bot token is configured', async () => {
    const sink = createSink('');

    const result = await sink.deliver(lead, destination, context);

    expect(result).toMatchObject({
      channel: 'max',
      chatId: 'user:42',
      status: 'failed',
      error: {
        code: 'MAX_BOT_TOKEN_MISSING',
      },
    });
  });
});

function createSinkWithBot(bot: unknown): MaxLeadSink {
  const sink = createSink('');

  Object.defineProperty(sink, 'defaultBot', {
    value: bot,
  });

  return sink;
}

function createSink(token: string): MaxLeadSink {
  return new MaxLeadSink({
    get: jest.fn().mockReturnValue(token),
  } as never);
}
