import {
  normalizePhone,
  validateContact,
  validateGuestCount,
} from '@/core/scenarios/reservation.validators';

describe('reservation validators', () => {
  it('accepts positive integer guest counts', () => {
    expect(validateGuestCount('3')).toEqual({ valid: true, value: 3 });
  });

  it('rejects non-positive or non-integer guest counts', () => {
    expect(validateGuestCount('0')).toEqual({ valid: false });
    expect(validateGuestCount('-1')).toEqual({ valid: false });
    expect(validateGuestCount('2.5')).toEqual({ valid: false });
    expect(validateGuestCount('two')).toEqual({ valid: false });
  });

  it('requires non-empty contact text', () => {
    expect(validateContact('  ')).toEqual({ valid: false });
    expect(validateContact(' Alex ')).toEqual({
      valid: true,
      value: 'Alex',
      normalizedPhone: undefined,
    });
  });

  it('normalizes phone-like contacts', () => {
    expect(normalizePhone('+7 (999) 111-22-33')).toBe('+79991112233');
    expect(normalizePhone('8 999 111 22 33')).toBe('+79991112233');
  });
});
