import { CONTENT_LINKS } from '../links';
import { CONTENT_MEDIA } from '../media';
import { ScreenDefinition } from '../screen-definition';
import { CONTENT_IDS, UI_ACTIONS } from '@/core/domain';

export const MENU_CATALOG_SCREEN: ScreenDefinition = {
  id: CONTENT_IDS.menuCatalogScreen,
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
          kind: 'callback',
          value: UI_ACTIONS.openHookahSlider,
        },
      ],
      [
        {
          id: 'menu_catalog.back',
          label: '⏪ Назад',
          kind: 'callback',
          value: UI_ACTIONS.backToMain,
        },
      ],
    ],
    metadata: {
      screenId: CONTENT_IDS.menuCatalogScreen,
    },
  },
};
