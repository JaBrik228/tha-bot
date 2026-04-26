import {
  FakeChannelClient,
  createFlowTestHarness,
  findButton,
} from '../support/flow-harness';

describe.each(['telegram', 'max'] as const)(
  'bot E2E flows through fake %s channel',
  (channelName) => {
    it('/start -> main menu', async () => {
      const harness = createFlowTestHarness();
      const channel = new FakeChannelClient(harness.flowEngine, channelName);

      const response = await channel.sendText('/start');

      expect(response.messages).toHaveLength(1);
      expect(findButton(response.messages[0]?.buttons, 'OPEN_MENU')).toBeDefined();
      expect(
        findButton(response.messages[0]?.buttons, 'START_RESERVATION'),
      ).toBeDefined();
    });

    it('open menu -> back', async () => {
      const harness = createFlowTestHarness();
      const channel = new FakeChannelClient(harness.flowEngine, channelName);

      const menuResponse = await channel.press('OPEN_MENU');
      const backResponse = await channel.press('BACK_TO_MAIN');

      expect(menuResponse.messages[0]?.metadata).toMatchObject({
        screenId: 'menu_catalog',
      });
      expect(findButton(menuResponse.messages[0]?.buttons, 'BACK_TO_MAIN')).toBeDefined();
      expect(backResponse.messages[0]?.metadata).toMatchObject({
        screenId: 'main_menu',
      });
      expect(
        harness.conversationStore.get(channel.channel, channel.chatId),
      ).toMatchObject({
        currentState: 'idle',
      });
    });

    it('reservation full flow -> lead created', async () => {
      const harness = createFlowTestHarness();
      const channel = new FakeChannelClient(harness.flowEngine, channelName);

      await channel.press('START_RESERVATION');
      await channel.sendText('May 1 at 20:00');
      await channel.sendText('2');
      const response = await channel.sendText('+7 999 111 22 33');

      expect(response.messages[0]?.metadata).toMatchObject({
        state: 'reservation.completed',
      });
      expect(harness.leadStore.allLeads()).toEqual([
        expect.objectContaining({
          type: 'reservation',
          channel: channelName,
          status: 'queued',
          payload: expect.objectContaining({
            dateTimeRaw: 'May 1 at 20:00',
            guestCount: 2,
            normalizedPhone: '+79991112233',
          }),
        }),
      ]);
    });

    it('feedback full flow -> lead created', async () => {
      const harness = createFlowTestHarness();
      const channel = new FakeChannelClient(harness.flowEngine, channelName);

      await channel.press('START_FEEDBACK');
      const response = await channel.sendText('Great service and music.');

      expect(response.messages[0]?.metadata).toMatchObject({
        state: 'feedback.completed',
      });
      expect(harness.leadStore.allLeads()).toEqual([
        expect.objectContaining({
          type: 'feedback',
          channel: channelName,
          status: 'queued',
          payload: {
            feedbackText: 'Great service and music.',
          },
        }),
      ]);
    });

    it('promo full flow -> lead created', async () => {
      const harness = createFlowTestHarness();
      const channel = new FakeChannelClient(harness.flowEngine, channelName);

      await channel.press('START_PROMO');
      const response = await channel.sendText(' spring-2026 ');

      expect(response.messages[0]?.metadata).toMatchObject({
        state: 'promo.completed',
      });
      expect(harness.leadStore.allLeads()).toEqual([
        expect.objectContaining({
          type: 'promo',
          channel: channelName,
          status: 'queued',
          payload: {
            promoCode: 'SPRING-2026',
            originalPromoCode: 'spring-2026',
          },
        }),
      ]);
    });
  },
);
