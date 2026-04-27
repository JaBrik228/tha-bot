import {
  parseMaxTargetFromChatId,
  readMaxTargetConfig,
} from '@/channels/max/max-target';

describe('MAX target helpers', () => {
  it('parses renderer chat ids consistently', () => {
    expect(parseMaxTargetFromChatId('user:42')).toEqual({
      kind: 'user',
      id: 42,
      chatId: 'user:42',
    });
    expect(parseMaxTargetFromChatId('100')).toEqual({
      kind: 'chat',
      id: 100,
      chatId: 'chat:100',
    });
  });

  it('reads lead destination target config by priority', () => {
    expect(
      readMaxTargetConfig({
        targetType: 'chat',
        targetId: '777',
        userId: '42',
      }),
    ).toEqual({
      kind: 'chat',
      id: 777,
      chatId: 'chat:777',
    });

    expect(readMaxTargetConfig({ userId: '42' })).toEqual({
      kind: 'user',
      id: 42,
      chatId: 'user:42',
    });
  });

  it('rejects invalid targets', () => {
    expect(readMaxTargetConfig({ chatId: 'chat:abc' })).toBeNull();
    expect(() => parseMaxTargetFromChatId('user:abc')).toThrow(
      'Invalid MAX target id: user:abc',
    );
  });
});
