import { CONTENT_MEDIA_ASSETS } from '../media';
import type { MediaCarouselDefinition } from '../media-carousel-definition';
import { CONTENT_IDS } from '@/core/domain';

export const HOOKAH_SLIDER_CAROUSEL_ID = CONTENT_IDS.hookahSliderCarousel;

export const HOOKAH_SLIDER_CAROUSEL: MediaCarouselDefinition = {
  id: HOOKAH_SLIDER_CAROUSEL_ID,
  slides: [
    {
      id: 'hookah_slider.classic',
      mediaKey: CONTENT_MEDIA_ASSETS.hookahClassic.key,
      caption:
        'Классическая чаша',
    },
    {
      id: 'hookah_slider.pineapple',
      mediaKey: CONTENT_MEDIA_ASSETS.hookahPineapple.key,
      caption:
        'На двойной ананасовой чаше',
    },
    {
      id: 'hookah_slider.grapefruit',
      mediaKey: CONTENT_MEDIA_ASSETS.hookahGrapefruit.key,
      caption:
        'На грейпфруте',
    },
    {
      id: 'hookah_slider.pomegranate',
      mediaKey: CONTENT_MEDIA_ASSETS.hookahPomegranate.key,
      caption:
        'На гранате',
    },
    {
      id: 'hookah_slider.cloud-of-sound',
      mediaKey: CONTENT_MEDIA_ASSETS.hookahCloudOfSound.key,
      caption:
        'Облако звука',
    },
    {
      id: 'hookah_slider.caribbean-cloud',
      mediaKey: CONTENT_MEDIA_ASSETS.hookahCaribbeanCloud.key,
      caption:
        'Карибское облако',
    },
  ],
} as const;
