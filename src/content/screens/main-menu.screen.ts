import { ScreenDefinition } from '../screen-definition';

export const MAIN_MENU_SCREEN: ScreenDefinition = {
  id: 'main_menu',
  message: {
    kind: 'text',
    text: `я бот-менеджер лаунж-бара \nThe Hook Area \nчем я могу Вам помочь?
    `,
    buttons: [
      [
        {
          id: 'main_menu.open_menu',
          label: 'Открыть меню',
          kind: 'callback',
          value: 'OPEN_MENU',
        },
      ],
      [
        {
          id: 'main_menu.book_table',
          label: 'Забронировать стол',
          kind: 'callback',
          value: 'START_RESERVATION',
        },
      ],
      [
        {
          id: 'main_menu.about',
          label: 'О нас',
          kind: 'callback',
          value: 'OPEN_ABOUT',
        },
      ],
      [
        {
          id: 'main_menu.feedback',
          label: 'Обратная связь',
          kind: 'callback',
          value: 'START_FEEDBACK',
        },
      ],
      [
        {
          id: 'main_menu.promo_code',
          label: 'Ввести промокод',
          kind: 'callback',
          value: 'START_PROMO',
        },
      ],
    ],
    metadata: {
      screenId: 'main_menu',
    },
  },
};
