import { CONTENT_MEDIA_ASSETS } from '../media';
import type { MediaCarouselDefinition } from '../media-carousel-definition';
import { CONTENT_IDS } from '@/core/domain';

export const HOOKAH_SLIDER_CAROUSEL_ID = CONTENT_IDS.hookahSliderCarousel;

export const HOOKAH_SLIDER_CAROUSEL: MediaCarouselDefinition = {
  id: HOOKAH_SLIDER_CAROUSEL_ID,
  slides: [
    {
      id: 'hookah_slider.classic',
      mediaKey: CONTENT_MEDIA_ASSETS.hookahSlideClassic.key,
      caption:
        'Легкие и сбалансированные кальяны с мягкой тягой и аккуратной подачей вкуса.',
    },
    {
      id: 'hookah_slider.bright',
      mediaKey: CONTENT_MEDIA_ASSETS.hookahSlideBright.key,
      caption:
        'Яркие фруктовые и десертные сочетания для тех, кто любит насыщенный аромат.',
    },
    {
      id: 'hookah_slider.signature',
      mediaKey: CONTENT_MEDIA_ASSETS.hookahSlideSignature.key,
      caption:
        'Фирменные миксы с подбором крепости и вкуса под настроение компании.',
    },
  ],
} as const;
