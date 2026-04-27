import { CONTENT_LINKS } from '../links';
import { CONTENT_MEDIA } from '../media';
import { ScreenDefinition } from '../screen-definition';

export const MENU_CATALOG_SCREEN: ScreenDefinition = {
  id: 'menu_catalog',
  message: {
    kind: 'text',
    text: 'Меню',
    media: {
      kind: 'photo',
      mediaKey: CONTENT_MEDIA.menuCatalogImageKey,
    },
    buttons: [
      [
        {
          id: 'menu_catalog.lounge_lunch',
          label: '🥘 Лаунж-ланч',
          kind: 'url',
          value: CONTENT_LINKS.menuLoungeLunch,
        },
        {
          id: 'menu_catalog.lenten_menu',
          label: '🥦 Постное меню',
          kind: 'url',
          value: CONTENT_LINKS.menuLenten,
        },
      ],
      [
        {
          id: 'menu_catalog.kitchen',
          label: '🍔 Кухня',
          kind: 'url',
          value: CONTENT_LINKS.menuKitchen,
        },
      ],
      [
        {
          id: 'menu_catalog.bar',
          label: '🍸 Бар',
          kind: 'url',
          value: CONTENT_LINKS.menuBar,
        },
      ],
      [
        {
          id: 'menu_catalog.hookah',
          label: '💨 Кальяны',
          kind: 'url',
          value: CONTENT_LINKS.menuHookah,
        },
      ],
      [
        {
          id: 'menu_catalog.back',
          label: '⏪ Назад',
          kind: 'callback',
          value: 'BACK_TO_MAIN',
        },
      ],
    ],
    metadata: {
      screenId: 'menu_catalog',
    },
  },
};
