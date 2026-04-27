import { NotFoundException } from '@nestjs/common';

import { CONTENT_LINKS } from '@/content/links';
import { CONTENT_MEDIA } from '@/content/media';
import { StaticContentProvider } from '@/content/static-content.provider';
import { UiButton } from '@/core/domain';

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
    expect(screen.message.text).toBe(
      'я бот-менеджер лаунж-бара\nОблако звука\nчем я могу Вам помочь?',
    );
    expect(openMenuButton).toMatchObject({
      label: '📕 Открыть меню',
      kind: 'callback',
      value: 'OPEN_MENU',
    });
    expect(feedbackButton).toMatchObject({
      label: '📝 Обратная связь',
      kind: 'callback',
      value: 'START_FEEDBACK',
    });
    expect(loyaltyButton).toMatchObject({
      label: '🎁 Карта лояльности',
      kind: 'callback',
      value: 'OPEN_LOYALTY_CARD',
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
    expect(screen.message.text).toBe(
      '🎁 Карта лояльности\n\nПолучайте бонусы и приятные привилегии при каждом посещении.\n\nОтсканируйте QR-код или зарегистрируйтесь по кнопке ниже 👇',
    );
    expect(registerButton).toMatchObject({
      label: 'Зарегистрировать карту',
      kind: 'url',
      value: CONTENT_LINKS.loyaltyCardRegistration,
    });
    expect(backButton).toMatchObject({
      label: '⏪ Назад',
      kind: 'callback',
      value: 'BACK_TO_MAIN',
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
    expect(screen.message.text).toBe(
      'Облако звука — лаунж-бар, где соединяются авторская кухня,\nпродуманный бар и безупречная работа кальянных мастеров.',
    );
    expect(routeButton).toMatchObject({
      label: '🚘 Маршрут',
      kind: 'url',
      value: CONTENT_LINKS.route,
    });
    expect(interiorsButton).toMatchObject({
      label: '🏙 Интерьеры',
      kind: 'url',
      value: CONTENT_MEDIA.interiorsGalleryUrl,
    });
    expect(websiteButton).toMatchObject({
      label: '🔗 Сайт',
      kind: 'url',
      value: CONTENT_LINKS.website,
    });
    expect(reviewsButton).toMatchObject({
      label: '💬 Отзывы',
      kind: 'url',
      value: CONTENT_LINKS.reviews,
    });
    expect(backButton).toMatchObject({
      label: '⏪ Назад',
      kind: 'callback',
      value: 'BACK_TO_MAIN',
    });
  });

  it('returns menu catalog screen with url links and back navigation', async () => {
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
    expect(screen.message.text).toBe('Меню');
    expect(kitchenButton).toMatchObject({
      label: '🍔 Кухня',
      kind: 'url',
      value: CONTENT_LINKS.menuKitchen,
    });
    expect(barButton).toMatchObject({
      label: '🍸 Бар',
      kind: 'url',
      value: CONTENT_LINKS.menuBar,
    });
    expect(hookahButton).toMatchObject({
      label: '💨 Кальяны',
      kind: 'url',
      value: CONTENT_LINKS.menuHookah,
    });
    expect(backButton).toMatchObject({
      label: '⏪ Назад',
      kind: 'callback',
      value: 'BACK_TO_MAIN',
    });
  });

  it('throws when screen does not exist', async () => {
    await expect(provider.getScreen('missing_screen')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('returns scenario text entries by key', async () => {
    await expect(provider.getText({ key: 'feedback.prompt' })).resolves.toBe(
      'Напишите Ваши предложения или замечания я с радостью их передам руководству 😉',
    );
    await expect(provider.getText({ key: 'reservation.cancel.label' })).resolves.toBe(
      'Отмена',
    );
  });
});

function findButton(
  rows: UiButton[][] | undefined,
  buttonId: string,
): UiButton | undefined {
  return rows?.flat().find((button) => button.id === buttonId);
}
