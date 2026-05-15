import { NotFoundException } from '@nestjs/common';

import { HOOKAH_SLIDER_CAROUSEL_ID } from '@/content/carousels/hookah-slider.carousel';
import { CONTENT_LINKS } from '@/content/links';
import { CONTENT_MEDIA } from '@/content/media';
import { StaticContentProvider } from '@/content/static-content.provider';
import { SCENARIO_TEXTS } from '@/content/texts/scenario-texts';
import { UI_ACTIONS, UiButton } from '@/core/domain';

describe('StaticContentProvider', () => {
  const provider = new StaticContentProvider();

  it('returns normalized main menu screen', async () => {
    const screen = await provider.getScreen('main_menu');
    const openMenuButton = findButton(
      screen.message.buttons,
      'main_menu.open_menu',
    );
    const feedbackButton = findButton(
      screen.message.buttons,
      'main_menu.feedback',
    );
    const loyaltyButton = findButton(
      screen.message.buttons,
      'main_menu.loyalty_card',
    );

    expect(screen.id).toBe('main_menu');
    expect(screen.message.kind).toBe('text');
    expect(screen.message.media).toEqual({
      kind: 'photo',
      mediaKey: 'general',
    });
    expect(screen.message.metadata).toMatchObject({
      screenId: 'main_menu',
    });
    expect(openMenuButton).toMatchObject({
      kind: 'callback',
      value: UI_ACTIONS.openMenu,
    });
    expect(feedbackButton).toMatchObject({
      kind: 'callback',
      value: UI_ACTIONS.startFeedback,
    });
    expect(loyaltyButton).toMatchObject({
      kind: 'callback',
      value: UI_ACTIONS.openLoyaltyCard,
    });
  });

  it('returns loyalty card screen with registration and back navigation', async () => {
    const screen = await provider.getScreen('loyalty_card');
    const registerButton = findButton(
      screen.message.buttons,
      'loyalty_card.register',
    );
    const backButton = findButton(screen.message.buttons, 'loyalty_card.back');

    expect(screen.id).toBe('loyalty_card');
    expect(screen.message.kind).toBe('text');
    expect(screen.message.media).toEqual({
      kind: 'photo',
      mediaKey: 'loyalty-card',
    });
    expect(registerButton).toMatchObject({
      kind: 'url',
      value: CONTENT_LINKS.loyaltyCardRegistration,
    });
    expect(backButton).toMatchObject({
      kind: 'callback',
      value: UI_ACTIONS.backToMain,
    });
  });

  it('returns about screen with url buttons and back navigation', async () => {
    const screen = await provider.getScreen('about');
    const routeButton = findButton(screen.message.buttons, 'about.route');
    const interiorsButton = findButton(screen.message.buttons, 'about.interiors');
    const websiteButton = findButton(screen.message.buttons, 'about.website');
    const reviewsButton = findButton(screen.message.buttons, 'about.reviews');
    const backButton = findButton(screen.message.buttons, 'about.back');

    expect(screen.id).toBe('about');
    expect(screen.message.kind).toBe('text');
    expect(routeButton).toMatchObject({
      kind: 'url',
      value: CONTENT_LINKS.route,
    });
    expect(interiorsButton).toMatchObject({
      kind: 'url',
      value: CONTENT_MEDIA.interiorsGalleryUrl,
    });
    expect(websiteButton).toMatchObject({
      kind: 'url',
      value: CONTENT_LINKS.website,
    });
    expect(reviewsButton).toMatchObject({
      kind: 'url',
      value: CONTENT_LINKS.reviews,
    });
    expect(backButton).toMatchObject({
      kind: 'callback',
      value: UI_ACTIONS.backToMain,
    });
  });

  it('returns menu catalog screen with hookah slider callback and back navigation', async () => {
    const screen = await provider.getScreen('menu_catalog');
    const kitchenButton = findButton(
      screen.message.buttons,
      'menu_catalog.kitchen',
    );
    const barButton = findButton(screen.message.buttons, 'menu_catalog.bar');
    const hookahButton = findButton(
      screen.message.buttons,
      'menu_catalog.hookah',
    );
    const backButton = findButton(screen.message.buttons, 'menu_catalog.back');

    expect(screen.id).toBe('menu_catalog');
    expect(screen.message.kind).toBe('text');
    expect(screen.message.media).toEqual({
      kind: 'photo',
      mediaKey: 'menu',
    });
    expect(kitchenButton).toMatchObject({
      kind: 'url',
      value: CONTENT_LINKS.menuKitchen,
    });
    expect(barButton).toMatchObject({
      kind: 'url',
      value: CONTENT_LINKS.menuBar,
    });
    expect(hookahButton).toMatchObject({
      kind: 'callback',
      value: UI_ACTIONS.openHookahSlider,
    });
    expect(backButton).toMatchObject({
      kind: 'callback',
      value: UI_ACTIONS.backToMain,
    });
  });

  it('returns hookah slider carousel with local slides', async () => {
    const carousel = await provider.getCarousel(HOOKAH_SLIDER_CAROUSEL_ID);

    expect(carousel.id).toBe(HOOKAH_SLIDER_CAROUSEL_ID);
    expect(carousel.slides).toHaveLength(6);
    expect(carousel.slides).toEqual([
      expect.objectContaining({
        id: 'hookah_slider.classic',
        mediaKey: 'classic_hookah',
      }),
      expect.objectContaining({
        id: 'hookah_slider.pineapple',
        mediaKey: 'pineapple_hookah',
      }),
      expect.objectContaining({
        id: 'hookah_slider.grapefruit',
        mediaKey: 'grapefruit_hookah',
      }),
      expect.objectContaining({
        id: 'hookah_slider.pomegranate',
        mediaKey: 'pomegranate_hookah',
      }),
      expect.objectContaining({
        id: 'hookah_slider.cloud-of-sound',
        mediaKey: 'cloud_of_sound_hookah',
      }),
      expect.objectContaining({
        id: 'hookah_slider.caribbean-cloud',
        mediaKey: 'caribbean_cloud_hookah',
      }),
    ]);
  });

  it('throws when screen does not exist', async () => {
    await expect(provider.getScreen('missing_screen')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('throws when carousel does not exist', async () => {
    await expect(provider.getCarousel('missing_carousel')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('returns scenario text entries by key', async () => {
    await expect(provider.getText({ key: 'feedback.prompt' })).resolves.toBe(
      SCENARIO_TEXTS['feedback.prompt'],
    );
    await expect(
      provider.getText({ key: 'reservation.cancel.label' }),
    ).resolves.toBe(SCENARIO_TEXTS['reservation.cancel.label']);
  });
});

function findButton(
  rows: UiButton[][] | undefined,
  buttonId: string,
): UiButton | undefined {
  return rows?.flat().find((button) => button.id === buttonId);
}
