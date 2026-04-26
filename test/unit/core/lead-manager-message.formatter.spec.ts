import { Lead } from '@/core/domain';
import { formatLeadForManagers } from '@/core/leads';

const baseLead: Lead = {
  id: 'lead-1',
  status: 'new',
  channel: 'telegram',
  externalUserId: 'user-1',
  createdAt: new Date('2026-04-24T12:00:00.000Z'),
  updatedAt: new Date('2026-04-24T12:00:00.000Z'),
};

describe('formatLeadForManagers', () => {
  it('formats reservation details clearly', () => {
    const message = formatLeadForManagers({
      ...baseLead,
      type: 'reservation',
      username: 'guest_user',
      phone: '+15551234567',
      payload: {
        dateTimeRaw: 'tomorrow 19:00',
        guestCount: 4,
        contactRaw: '+1 555 123 4567',
        normalizedPhone: '+15551234567',
      },
    });

    expect(message).toContain(
      '\u041d\u043e\u0432\u044b\u0439 reservation \u043b\u0438\u0434',
    );
    expect(message).toContain('Lead');
    expect(message).toContain('Channel: TELEGRAM');
    expect(message).toContain('Username: @guest_user');
    expect(message).toContain('Phone: +15551234567');
    expect(message).toContain('Date/time: tomorrow 19:00');
    expect(message).toContain('Guests: 4');
  });

  it('formats feedback details clearly', () => {
    const message = formatLeadForManagers({
      ...baseLead,
      type: 'feedback',
      payload: {
        feedbackText: 'Loved the lunch menu',
      },
    });

    expect(message).toContain(
      '\u041d\u043e\u0432\u044b\u0439 feedback \u043b\u0438\u0434',
    );
    expect(message).toContain('Message: Loved the lunch menu');
    expect(message).toContain('Username: ');
  });

  it('formats promo details clearly', () => {
    const message = formatLeadForManagers({
      ...baseLead,
      type: 'promo',
      payload: {
        promoCode: 'SPRING20',
        originalPromoCode: 'spring20',
      },
    });

    expect(message).toContain(
      '\u041d\u043e\u0432\u044b\u0439 promo \u043b\u0438\u0434',
    );
    expect(message).toContain('Code: SPRING20');
    expect(message).toContain('Original input: spring20');
  });
});
