import { Inject, Injectable } from '@nestjs/common';

import { isRecord } from '@/common/type-guards';
import {
  CONTENT_IDS,
  ContentProvider,
  CONTENT_PROVIDER,
  IncomingEvent,
  MediaCarouselDefinition,
  MediaCarouselSlide,
  ScenarioContext,
  ScenarioHandleResult,
  ScenarioHandler,
  UI_ACTIONS,
  UiButton,
  UiMessage,
} from '@/core/domain';

import { buildScreenResult, getEventAction } from './navigation-handler.utils';

const HOOKAH_SLIDER_STATE = CONTENT_IDS.hookahSliderCarousel;
const MENU_CATALOG_SCREEN_ID = CONTENT_IDS.menuCatalogScreen;
const FIRST_SLIDE_INDEX = 0;
const SLIDER_ACTIONS = new Set<string>([
  UI_ACTIONS.hookahSliderPrev,
  UI_ACTIONS.hookahSliderNext,
  UI_ACTIONS.hookahSliderBackToMenu,
]);

interface HookahSliderStateData {
  slideIndex: number;
}

@Injectable()
export class HookahSliderHandler implements ScenarioHandler {
  constructor(
    @Inject(CONTENT_PROVIDER)
    private readonly contentProvider: ContentProvider,
  ) {}

  canHandle(event: IncomingEvent, context: ScenarioContext): boolean {
    const action = getEventAction(event);

    if (action === UI_ACTIONS.openHookahSlider) {
      return true;
    }

    if (context.currentState !== HOOKAH_SLIDER_STATE) {
      return false;
    }

    return action === null || SLIDER_ACTIONS.has(action);
  }

  async handle(
    event: IncomingEvent,
    context: ScenarioContext,
  ): Promise<ScenarioHandleResult> {
    const action = getEventAction(event);

    if (!this.canHandle(event, context)) {
      throw new Error('HookahSliderHandler received unsupported input');
    }

    if (action === UI_ACTIONS.hookahSliderBackToMenu) {
      return buildScreenResult(this.contentProvider, MENU_CATALOG_SCREEN_ID);
    }

    const carousel = await this.contentProvider.getCarousel(
      CONTENT_IDS.hookahSliderCarousel,
    );
    const lastSlideIndex = Math.max(carousel.slides.length - 1, 0);
    const slideIndex = this.resolveSlideIndex(
      action,
      this.toSliderStateData(context.state).slideIndex,
      lastSlideIndex,
    );

    return this.buildSlideResult(carousel, slideIndex);
  }

  private buildSlideResult(
    carousel: MediaCarouselDefinition,
    slideIndex: number,
  ): ScenarioHandleResult {
    const lastSlideIndex = Math.max(carousel.slides.length - 1, 0);
    const currentSlideIndex = clampSlideIndex(slideIndex, lastSlideIndex);
    const slide = carousel.slides[currentSlideIndex];

    if (!slide) {
      throw new Error(
        `Carousel "${carousel.id}" does not contain slide #${slideIndex}`,
      );
    }

    return {
      response: {
        messages: [
          this.buildSlideMessage(slide, {
            slideIndex: currentSlideIndex,
            slideCount: carousel.slides.length,
          }),
        ],
      },
      transition: {
        state: HOOKAH_SLIDER_STATE,
        stateData: {
          slideIndex: currentSlideIndex,
        },
      },
    };
  }

  private buildSlideMessage(
    slide: MediaCarouselSlide,
    options: {
      slideIndex: number;
      slideCount: number;
    },
  ): UiMessage {
    return {
      kind: 'text',
      text: `${options.slideIndex + 1}/${options.slideCount}\n\n${slide.caption}`,
      media: {
        kind: 'photo',
        mediaKey: slide.mediaKey,
      },
      buttons: this.buildButtons(options.slideIndex, options.slideCount),
      metadata: {
        screenId: HOOKAH_SLIDER_STATE,
        slideId: slide.id,
        slideIndex: options.slideIndex,
        slideCount: options.slideCount,
      },
    };
  }

  private buildButtons(
    slideIndex: number,
    slideCount: number,
  ): UiButton[][] {
    const navigationButtons: UiButton[] = [];

    if (slideIndex > 0) {
      navigationButtons.push({
        id: 'hookah_slider.prev',
        label: '◀ Предыдущее',
        kind: 'callback',
        value: UI_ACTIONS.hookahSliderPrev,
      });
    }

    if (slideIndex < slideCount - 1) {
      navigationButtons.push({
        id: 'hookah_slider.next',
        label: 'Следующее ▶',
        kind: 'callback',
        value: UI_ACTIONS.hookahSliderNext,
      });
    }

    return [
      ...(navigationButtons.length > 0 ? [navigationButtons] : []),
      [
        {
          id: 'hookah_slider.back_to_menu',
          label: '⏪ К меню',
          kind: 'callback',
          value: UI_ACTIONS.hookahSliderBackToMenu,
        },
      ],
    ];
  }

  private toSliderStateData(
    value: Readonly<Record<string, unknown>> | undefined,
  ): HookahSliderStateData {
    if (!isRecord(value)) {
      return {
        slideIndex: FIRST_SLIDE_INDEX,
      };
    }

    return {
      slideIndex:
        typeof value.slideIndex === 'number' && Number.isInteger(value.slideIndex)
          ? value.slideIndex
          : FIRST_SLIDE_INDEX,
    };
  }

  private resolveSlideIndex(
    action: string | null,
    slideIndex: number,
    lastSlideIndex: number,
  ): number {
    const currentSlideIndex = clampSlideIndex(slideIndex, lastSlideIndex);

    if (action === UI_ACTIONS.openHookahSlider) {
      return FIRST_SLIDE_INDEX;
    }

    if (action === UI_ACTIONS.hookahSliderPrev) {
      return Math.max(currentSlideIndex - 1, FIRST_SLIDE_INDEX);
    }

    if (action === UI_ACTIONS.hookahSliderNext) {
      return Math.min(currentSlideIndex + 1, lastSlideIndex);
    }

    return currentSlideIndex;
  }
}

function clampSlideIndex(slideIndex: number, lastSlideIndex: number): number {
  return Math.min(Math.max(slideIndex, 0), lastSlideIndex);
}
