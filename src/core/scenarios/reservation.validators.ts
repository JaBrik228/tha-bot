export interface GuestCountValidationResult {
  valid: boolean;
  value?: number;
}

export interface ContactValidationResult {
  valid: boolean;
  value?: string;
  normalizedPhone?: string;
}

export function validateGuestCount(
  input: string | undefined,
): GuestCountValidationResult {
  const value = input?.trim();

  if (!value || !/^\d+$/.test(value)) {
    return { valid: false };
  }

  const guestCount = Number(value);

  if (!Number.isSafeInteger(guestCount) || guestCount <= 0) {
    return { valid: false };
  }

  return {
    valid: true,
    value: guestCount,
  };
}

export function validateContact(
  input: string | undefined,
): ContactValidationResult {
  const value = input?.trim();

  if (!value) {
    return { valid: false };
  }

  return {
    valid: true,
    value,
    normalizedPhone: normalizePhone(value),
  };
}

export function normalizePhone(input: string): string | undefined {
  const trimmed = input.trim();
  const digits = trimmed.replace(/\D/g, '');

  if (digits.length < 7) {
    return undefined;
  }

  if (digits.length === 11 && digits.startsWith('8')) {
    return `+7${digits.slice(1)}`;
  }

  if (trimmed.startsWith('+')) {
    return `+${digits}`;
  }

  return `+${digits}`;
}
