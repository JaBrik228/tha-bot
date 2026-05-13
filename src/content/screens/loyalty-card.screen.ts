import { CONTENT_LINKS } from '../links';
import { CONTENT_MEDIA } from '../media';
import { ScreenDefinition } from '../screen-definition';
import { UI_ACTIONS } from '@/core/domain';

export const LOYALTY_CARD_SCREEN: ScreenDefinition = {
  id: 'loyalty_card',
  message: {
    kind: 'text',
    text: '🎁 Карта лояльности\n\nПолучайте бонусы и приятные привилегии при каждом посещении.\n\nОтсканируйте QR-код или зарегистрируйтесь по кнопке ниже 👇',
    media: {
      kind: 'photo',
      mediaKey: CONTENT_MEDIA.loyaltyCardImageKey,
    },
    buttons: [
      [
        {
          id: 'loyalty_card.register',
          label: 'Зарегистрировать карту',
          kind: 'url',
          value: CONTENT_LINKS.loyaltyCardRegistration,
        },
      ],
      [
        {
          id: 'loyalty_card.back',
          label: '⏪ Назад',
          kind: 'callback',
          value: UI_ACTIONS.backToMain,
        },
      ],
    ],
    metadata: {
      screenId: 'loyalty_card',
    },
  },
};
