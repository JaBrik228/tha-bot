import { Injectable, NotFoundException } from '@nestjs/common';

import { ContentLookup, ContentProvider } from '@/core/domain/ports/content-provider';

import {
  HOOKAH_SLIDER_CAROUSEL,
  HOOKAH_SLIDER_CAROUSEL_ID,
} from './carousels/hookah-slider.carousel';
import type { MediaCarouselDefinition } from './media-carousel-definition';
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

const CAROUSELS: Record<string, MediaCarouselDefinition> = {
  [HOOKAH_SLIDER_CAROUSEL_ID]: HOOKAH_SLIDER_CAROUSEL,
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
    return this.getContentEntry(SCREENS, screenId, 'Screen');
  }

  getCarousel(carouselId: string): Promise<MediaCarouselDefinition> {
    return this.getContentEntry(CAROUSELS, carouselId, 'Carousel');
  }

  private getContentEntry<T>(
    entries: Record<string, T>,
    id: string,
    kind: string,
  ): Promise<T> {
    const entry = entries[id];

    if (!entry) {
      return Promise.reject(new NotFoundException(`${kind} "${id}" not found`));
    }

    return Promise.resolve(entry);
  }
}
