import {
  FakeChannelClient,
  createFlowTestHarness,
  findButton,
} from '../support/flow-harness';
import { isRecord } from '@/common/type-guards';
import { UI_ACTIONS } from '@/core/domain';

describe.each(['telegram', 'max'] as const)(
  'bot E2E flows through fake %s channel',
  (channelName) => {
    it('/start -> main menu', async () => {
      const harness = createFlowTestHarness();
      const channel = new FakeChannelClient(harness.flowEngine, channelName);

      const response = await channel.sendText('/start');

      expect(response.messages).toHaveLength(1);
      expect(
        findButton(response.messages[0]?.buttons, UI_ACTIONS.openMenu),
      ).toBeDefined();
      expect(
        findButton(response.messages[0]?.buttons, UI_ACTIONS.startReservation),
      ).toBeDefined();
    });

    it('open menu -> back', async () => {
      const harness = createFlowTestHarness();
      const channel = new FakeChannelClient(harness.flowEngine, channelName);

      const menuResponse = await channel.press(UI_ACTIONS.openMenu);
      const backResponse = await channel.press(UI_ACTIONS.backToMain);

      expect(menuResponse.messages[0]?.metadata).toMatchObject({
        screenId: 'menu_catalog',
      });
      expect(
        findButton(menuResponse.messages[0]?.buttons, UI_ACTIONS.backToMain),
      ).toBeDefined();
      expect(backResponse.messages[0]?.metadata).toMatchObject({
        screenId: 'main_menu',
      });
      expect(
        harness.conversationStore.get(channel.channel, channel.chatId),
      ).toMatchObject({
        currentState: 'idle',
      });
    });

    it('open menu -> hookah slider -> back to menu', async () => {
      const harness = createFlowTestHarness();
      const channel = new FakeChannelClient(harness.flowEngine, channelName);

      const menuResponse = await channel.press(UI_ACTIONS.openMenu);
      const firstSlideResponse = await channel.press(UI_ACTIONS.openHookahSlider);
      const backToMenuResponse = await channel.press(
        UI_ACTIONS.hookahSliderBackToMenu,
      );

      expect(
        findButton(menuResponse.messages[0]?.buttons, UI_ACTIONS.openHookahSlider),
      ).toBeDefined();
      expect(firstSlideResponse.messages[0]?.metadata).toMatchObject({
        screenId: 'hookah_slider',
        slideIndex: 0,
        slideCount: 3,
      });
      expect(backToMenuResponse.messages[0]?.metadata).toMatchObject({
        screenId: 'menu_catalog',
      });
      expect(
        harness.conversationStore.get(channel.channel, channel.chatId),
      ).toMatchObject({
        currentState: 'menu_catalog',
        stateData: {
          screenId: 'menu_catalog',
        },
      });
    });

    it('reservation full flow -> lead created', async () => {
      const harness = createFlowTestHarness();
      const channel = new FakeChannelClient(harness.flowEngine, channelName);

      await channel.press(UI_ACTIONS.startReservation);
      await channel.sendText('May 1 at 20:00');
      await channel.sendText('2');
      const response = await channel.sendText('+7 999 111 22 33');

      expect(response.messages[0]?.metadata).toMatchObject({
        state: 'reservation.completed',
      });
      const [lead] = harness.leadStore.allLeads();

      expect(lead).toBeDefined();
      expect(lead?.type).toBe('reservation');
      expect(lead?.channel).toBe(channelName);
      expect(lead?.status).toBe('queued');
      expect(isRecord(lead?.payload)).toBe(true);

      if (!isRecord(lead?.payload)) {
        throw new Error('Expected reservation lead payload to be an object.');
      }

      expect(lead.payload).toMatchObject({
        dateTimeRaw: 'May 1 at 20:00',
        guestCount: 2,
        normalizedPhone: '+79991112233',
      });
    });

    it('feedback full flow -> lead created', async () => {
      const harness = createFlowTestHarness();
      const channel = new FakeChannelClient(harness.flowEngine, channelName);

      await channel.press(UI_ACTIONS.startFeedback);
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

    it('loyalty card screen -> back', async () => {
      const harness = createFlowTestHarness();
      const channel = new FakeChannelClient(harness.flowEngine, channelName);

      const loyaltyResponse = await channel.press(UI_ACTIONS.openLoyaltyCard);
      const backResponse = await channel.press(UI_ACTIONS.backToMain);

      expect(loyaltyResponse.messages[0]?.metadata).toMatchObject({
        screenId: 'loyalty_card',
      });
      expect(
        findButton(loyaltyResponse.messages[0]?.buttons, 'https://pbc.su/RsvSdD'),
      ).toBeDefined();
      expect(
        findButton(loyaltyResponse.messages[0]?.buttons, UI_ACTIONS.backToMain),
      ).toBeDefined();
      expect(backResponse.messages[0]?.metadata).toMatchObject({
        screenId: 'main_menu',
      });
      expect(harness.leadStore.allLeads()).toEqual([]);
    });
  },
);
