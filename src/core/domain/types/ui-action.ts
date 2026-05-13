export const UI_ACTIONS = {
  openMenu: 'OPEN_MENU',
  openAbout: 'OPEN_ABOUT',
  openLoyaltyCard: 'OPEN_LOYALTY_CARD',
  openHookahSlider: 'OPEN_HOOKAH_SLIDER',
  backToMain: 'BACK_TO_MAIN',
  hookahSliderPrev: 'HOOKAH_SLIDER_PREV',
  hookahSliderNext: 'HOOKAH_SLIDER_NEXT',
  hookahSliderBackToMenu: 'HOOKAH_SLIDER_BACK_TO_MENU',
  startReservation: 'START_RESERVATION',
  startFeedback: 'START_FEEDBACK',
  cancel: 'CANCEL',
} as const;

export type UiAction = (typeof UI_ACTIONS)[keyof typeof UI_ACTIONS];
