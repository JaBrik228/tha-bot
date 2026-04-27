import { CONTENT_LINKS } from '../links';
import { CONTENT_MEDIA } from '../media';
import { ScreenDefinition } from '../screen-definition';

export const ABOUT_SCREEN: ScreenDefinition = {
  id: 'about',
  message: {
    kind: 'text',
    text: 'THE HOOK AREA — лаунж-бар, где соединяются авторская кухня,\nпродуманный бар и безупречная работа кальянных мастеров.',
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
          id: 'about.youtube',
          label: '🎥 YouTube',
          kind: 'url',
          value: CONTENT_LINKS.youtube,
        },
        {
          id: 'about.telegram',
          label: '🔗 Telegram',
          kind: 'url',
          value: CONTENT_LINKS.telegram,
        },
      ],
      [
        {
          id: 'about.vk',
          label: '🔗 Вконтакте',
          kind: 'url',
          value: CONTENT_LINKS.vk,
        },
        {
          id: 'about.website',
          label: '🔗 Сайт',
          kind: 'url',
          value: CONTENT_LINKS.website,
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
