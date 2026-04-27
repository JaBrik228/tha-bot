import { NotFoundException } from '@nestjs/common';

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
      'я бот-менеджер лаунж-бара\nThe Hook Area\nчем я могу Вам помочь?',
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
      value: 'https://pbc.su/RsvSdD',
    });
    expect(backButton).toMatchObject({
      label: '⏪ Назад',
      kind: 'callback',
      value: 'BACK_TO_MAIN',
    });
  });

  it('returns about screen with url buttons and back navigation', async () => {
    const screen = await provider.getScreen('about');
    const telegramButton = findButton(screen.message.buttons, 'about.telegram');
    const backButton = findButton(screen.message.buttons, 'about.back');

    expect(screen.id).toBe('about');
    expect(screen.message.kind).toBe('text');
    expect(telegramButton).toMatchObject({
      label: '🔗 Telegram',
      kind: 'url',
    });
    expect(backButton).toMatchObject({
      label: '⏪ Назад',
      kind: 'callback',
      value: 'BACK_TO_MAIN',
    });
  });

  it('returns menu catalog screen with url links and back navigation', async () => {
    const screen = await provider.getScreen('menu_catalog');
    const lunchButton = findButton(
      screen.message.buttons,
      'menu_catalog.lounge_lunch',
    );
    const backButton = findButton(screen.message.buttons, 'menu_catalog.back');

    expect(screen.id).toBe('menu_catalog');
    expect(screen.message.kind).toBe('text');
    expect(screen.message.media).toEqual({
      kind: 'photo',
      mediaKey: 'menu',
    });
    expect(lunchButton).toMatchObject({
      label: '🥘 Лаунж-ланч',
      kind: 'url',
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
