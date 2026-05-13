import type {
  Channel,
  MediaCarouselDefinition,
  ScreenDefinition,
} from '../types';

export const CONTENT_PROVIDER = Symbol('CONTENT_PROVIDER');

export interface ContentLookup {
  key: string;
  locale?: string;
  channel?: Channel;
  params?: Record<string, string | number | boolean | Date>;
}

export interface ContentProvider {
  getText(lookup: ContentLookup): Promise<string>;
  getScreen(screenId: string): Promise<ScreenDefinition>;
  getCarousel(carouselId: string): Promise<MediaCarouselDefinition>;
}
