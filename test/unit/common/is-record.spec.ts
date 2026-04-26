import { isRecord } from '@/common/type-guards/is-record';

describe('isRecord', () => {
  it('returns true for an empty object', () => {
    expect(isRecord({})).toBe(true);
  });

  it('returns true for an object with keys', () => {
    expect(isRecord({ key: 'value', count: 1 })).toBe(true);
  });

  it('returns false for null', () => {
    expect(isRecord(null)).toBe(false);
  });

  it('returns false for an array', () => {
    expect(isRecord([])).toBe(false);
  });

  it('returns false for a string', () => {
    expect(isRecord('value')).toBe(false);
  });

  it('returns false for a number', () => {
    expect(isRecord(42)).toBe(false);
  });

  it('returns false for a boolean', () => {
    expect(isRecord(true)).toBe(false);
  });

  it('returns false for a function', () => {
    expect(
      isRecord(() => {
        return 'value';
      }),
    ).toBe(false);
  });
});
