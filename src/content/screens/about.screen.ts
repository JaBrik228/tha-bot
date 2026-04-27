import { CONTENT_LINKS } from '../links';
import { CONTENT_MEDIA } from '../media';
import { ScreenDefinition } from '../screen-definition';

export const ABOUT_SCREEN: ScreenDefinition = {
  id: 'about',
  message: {
    kind: 'text',
    text: 'Облако звука — лаунж-бар, где соединяются авторская кухня,\nпродуманный бар и безупречная работа кальянных мастеров.',
    buttons: [
      [
        {
          id: 'about.route',
          label: '🚘 Маршрут',
          kind: 'url',
          value: CONTENT_LINKS.route,
        },
        {
          id: 'about.interiors',
          label: '🏙 Интерьеры',
          kind: 'url',
          value: CONTENT_MEDIA.interiorsGalleryUrl,
        },
      ],
      [
        {
          id: 'about.website',
          label: '🔗 Сайт',
          kind: 'url',
          value: CONTENT_LINKS.website,
        },
        {
          id: 'about.reviews',
          label: '💬 Отзывы',
          kind: 'url',
          value: CONTENT_LINKS.reviews,
        },
      ],
      [
        {
          id: 'about.back',
          label: '⏪ Назад',
          kind: 'callback',
          value: 'BACK_TO_MAIN',
        },
      ],
    ],
    metadata: {
      screenId: 'about',
    },
  },
};
