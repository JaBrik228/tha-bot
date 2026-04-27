import { Injectable, NotFoundException } from '@nestjs/common';

import { ContentLookup, ContentProvider } from '@/core/domain/ports/content-provider';

import { ABOUT_SCREEN } from './screens/about.screen';
import { LOYALTY_CARD_SCREEN } from './screens/loyalty-card.screen';
import { MAIN_MENU_SCREEN } from './screens/main-menu.screen';
import { MENU_CATALOG_SCREEN } from './screens/menu-catalog.screen';
import { ScreenDefinition } from './screen-definition';
import { SCENARIO_TEXTS } from './texts/scenario-texts';

const SCREENS: Record<string, ScreenDefinition> = {
  [MAIN_MENU_SCREEN.id]: MAIN_MENU_SCREEN,
  [MENU_CATALOG_SCREEN.id]: MENU_CATALOG_SCREEN,
  [ABOUT_SCREEN.id]: ABOUT_SCREEN,
  [LOYALTY_CARD_SCREEN.id]: LOYALTY_CARD_SCREEN,
};

@Injectable()
export class StaticContentProvider implements ContentProvider {
  async getText(lookup: ContentLookup): Promise<string> {
    const text = SCENARIO_TEXTS[lookup.key as keyof typeof SCENARIO_TEXTS];

    if (text) {
      return text;
    }

    const screen = await this.getScreen(lookup.key);
    return screen.message.text;
  }

  getScreen(screenId: string): Promise<ScreenDefinition> {
    const screen = SCREENS[screenId];

    if (!screen) {
      return Promise.reject(
        new NotFoundException(`Screen "${screenId}" not found`),
      );
    }

    return Promise.resolve(screen);
  }
}
