export const SCENARIO_TEXTS = {
  'feedback.prompt': 'Write your feedback in one message.',
  'feedback.validation.empty': 'Feedback text must not be empty.',
  'feedback.success': 'Feedback received. Thank you.',
  'feedback.cancel.label': 'Cancel',
  'promo.prompt': 'Enter your promo code.',
  'promo.validation.empty': 'Promo code must not be empty.',
  'promo.success': 'Promo code received. We will apply it if valid.',
  'promo.cancel.label': 'Cancel',
  'reservation.prompt.date_time':
    'When should we reserve the table? Send date and time.',
  'reservation.validation.date_time': 'Send date and time as text.',
  'reservation.prompt.guest_count': 'How many guests?',
  'reservation.validation.guest_count':
    'Send a positive whole number of guests.',
  'reservation.prompt.contact': 'Send a contact phone or name.',
  'reservation.validation.contact': 'Send a non-empty contact.',
  'reservation.error.state_lost':
    'Reservation details were lost. Let us start again.',
  'reservation.success':
    'Reservation request is created. We will contact you soon.',
  'reservation.cancel.label': 'Cancel',
} as const;
