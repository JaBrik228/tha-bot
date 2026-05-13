export interface MediaCarouselSlide {
  id: string;
  mediaKey: string;
  caption: string;
}

export interface MediaCarouselDefinition {
  id: string;
  slides: readonly MediaCarouselSlide[];
}
