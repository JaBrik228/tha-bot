import { UnauthorizedException } from '@nestjs/common';

export function assertWebhookSecret(
  actualSecret: string | undefined,
  expectedSecret: string,
  message: string,
): void {
  if (expectedSecret && actualSecret !== expectedSecret) {
    throw new UnauthorizedException(message);
  }
}
