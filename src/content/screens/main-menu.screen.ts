import { CONTENT_MEDIA } from '../media';
import { ScreenDefinition } from '../screen-definition';
import { CONTENT_IDS, UI_ACTIONS } from '@/core/domain';

export const MAIN_MENU_SCREEN: ScreenDefinition = {
  id: CONTENT_IDS.mainMenuScreen,
  message: {
    kind: 'text',
    text: 'я бот-менеджер\nОблако звука\nчем я могу Вам помочь?',
    media: {
      kind: 'photo',
      mediaKey: CONTENT_MEDIA.mainMenuImageKey,
    },
    buttons: [
      [
        {
          id: 'main_menu.open_menu',
          label: '📕 Открыть меню',
          kind: 'callback',
          value: UI_ACTIONS.openMenu,
        },
      ],
      [
        {
          id: 'main_menu.book_table',
          label: '🖊 Забронировать стол',
          kind: 'callback',
          value: UI_ACTIONS.startReservation,
        },
      ],
      [
        {
          id: 'main_menu.about',
          label: '🔎 О нас',
          kind: 'callback',
          value: UI_ACTIONS.openAbout,
        },
      ],
      [
        {
          id: 'main_menu.feedback',
          label: '📝 Обратная связь',
          kind: 'callback',
          value: UI_ACTIONS.startFeedback,
        },
      ],
      [
        {
          id: 'main_menu.loyalty_card',
          label: '🎁 Карта лояльности',
          kind: 'callback',
          value: UI_ACTIONS.openLoyaltyCard,
        },
      ],
    ],
    metadata: {
      screenId: CONTENT_IDS.mainMenuScreen,
    },
  },
};
