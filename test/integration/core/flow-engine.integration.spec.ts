import {
  FakeChannelClient,
  createFlowTestHarness,
  findButton,
} from '../../support/flow-harness';
import { isRecord } from '@/common/type-guards';

describe('FlowEngine integration with fake repositories', () => {
  it('persists navigation state through real handlers and fake stores', async () => {
    const harness = createFlowTestHarness();
    const channel = new FakeChannelClient(harness.flowEngine, 'telegram');

    const startResponse = await channel.sendText('/start');

    expect(startResponse.messages).toHaveLength(1);
    expect(findButton(startResponse.messages[0]?.buttons, 'OPEN_MENU')).toBeDefined();

    const menuResponse = await channel.press('OPEN_MENU');
    const conversation = harness.conversationStore.get(
      channel.channel,
      channel.chatId,
    );

    expect(menuResponse.messages[0]?.metadata).toMatchObject({
      screenId: 'menu_catalog',
    });
    expect(conversation).toMatchObject({
      currentState: 'menu_catalog',
      stateData: {
        screenId: 'menu_catalog',
      },
    });
  });

  it('runs a reservation flow through real handlers and creates one queued lead', async () => {
    const harness = createFlowTestHarness();
    const channel = new FakeChannelClient(harness.flowEngine, 'max');

    await channel.press('START_RESERVATION');
    await channel.sendText('May 1 at 20:00');
    await channel.sendText('4');
    const response = await channel.sendText('+7 (999) 111-22-33');

    expect(response.messages[0]?.metadata).toMatchObject({
      state: 'reservation.completed',
    });
    const [lead] = harness.leadStore.allLeads();

    expect(lead).toBeDefined();
    expect(lead?.type).toBe('reservation');
    expect(lead?.status).toBe('queued');
    expect(lead?.channel).toBe('max');
    expect(lead?.externalUserId).toBe(channel.userId);
    expect(lead?.phone).toBe('+79991112233');
    expect(isRecord(lead?.payload)).toBe(true);

    if (!isRecord(lead?.payload)) {
      throw new Error('Expected reservation lead payload to be an object.');
    }

    expect(lead.payload).toMatchObject({
      dateTimeRaw: 'May 1 at 20:00',
      guestCount: 4,
    });
    expect(harness.leadDeliveryQueue.enqueuedLeads).toHaveLength(1);
  });

  it('treats a repeated update as idempotent and does not run handlers twice', async () => {
    const harness = createFlowTestHarness();
    const channel = new FakeChannelClient(harness.flowEngine, 'telegram');
    const event = channel.createTextEvent('/start', 'same-update-id');

    const firstResponse = await channel.sendEvent(event);
    const duplicateResponse = await channel.sendEvent(event);

    expect(firstResponse.messages).toHaveLength(1);
    expect(duplicateResponse).toEqual({
      messages: [],
      metadata: {
        duplicate: true,
      },
    });
    expect(
      harness.processedUpdateStore.getStatus('telegram', 'same-update-id'),
    ).toBe('processed');
  });
});
