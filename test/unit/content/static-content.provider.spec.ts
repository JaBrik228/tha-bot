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
    const promoButton = findButton(
      screen.message.buttons,
      'main_menu.promo_code',
    );

    expect(screen.id).toBe('main_menu');
    expect(screen.message.kind).toBe('text');
    expect(screen.message.text).toEqual(expect.any(String));
    expect(openMenuButton).toMatchObject({
      kind: 'callback',
      value: 'OPEN_MENU',
    });
    expect(feedbackButton).toMatchObject({
      kind: 'callback',
      value: 'START_FEEDBACK',
    });
    expect(promoButton).toMatchObject({
      kind: 'callback',
      value: 'START_PROMO',
    });
  });

  it('returns about screen with url buttons and back navigation', async () => {
    const screen = await provider.getScreen('about');
    const telegramButton = findButton(screen.message.buttons, 'about.telegram');
    const backButton = findButton(screen.message.buttons, 'about.back');

    expect(screen.id).toBe('about');
    expect(screen.message.kind).toBe('text');
    expect(telegramButton).toMatchObject({
      label: 'Telegram',
      kind: 'url',
    });
    expect(backButton).toMatchObject({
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
    expect(lunchButton).toMatchObject({
      kind: 'url',
    });
    expect(backButton).toMatchObject({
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
      'Write your feedback in one message.',
    );
    await expect(provider.getText({ key: 'promo.success' })).resolves.toBe(
      'Promo code received. We will apply it if valid.',
    );
  });
});

function findButton(
  rows: UiButton[][] | undefined,
  buttonId: string,
): UiButton | undefined {
  return rows?.flat().find((button) => button.id === buttonId);
}
