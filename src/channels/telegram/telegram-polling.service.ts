import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnApplicationShutdown,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Bot } from 'grammy';
import type { Update } from 'grammy/types';

import { AppConfig } from '@/config/configuration';

import { IncomingUpdateProcessor } from '../incoming-update.processor';
import { TelegramAdapter } from './telegram.adapter';

@Injectable()
export class TelegramPollingService
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(TelegramPollingService.name);
  private bot: Bot | null = null;
  private pollingPromise: Promise<void> | null = null;

  constructor(
    private readonly configService: ConfigService<AppConfig, true>,
    private readonly telegramAdapter: TelegramAdapter,
    private readonly incomingUpdateProcessor: IncomingUpdateProcessor,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const mode = this.configService.get('telegram.updatesMode', {
      infer: true,
    });

    if (mode !== 'polling') {
      return;
    }

    const token = this.configService.get('telegram.botToken', { infer: true });

    if (!token) {
      this.logger.warn(
        'Telegram polling is enabled, but bot token is missing.',
      );
      return;
    }

    this.bot = new Bot(token);
    this.bot.on(['message', 'callback_query'], async (ctx) => {
      await this.handleUpdate(ctx.update);
    });
    this.bot.catch((error) => {
      this.logger.error(
        `Telegram polling middleware failed: ${getErrorMessage(error.error)}`,
      );
    });

    await this.bot.api.deleteWebhook({ drop_pending_updates: false });

    this.pollingPromise = this.bot.start({
      allowed_updates: ['message', 'callback_query'],
      drop_pending_updates: false,
      onStart: (botInfo) => {
        this.logger.log(
          `Telegram long polling started for @${botInfo.username}.`,
        );
      },
    });
    this.pollingPromise.catch((error) => {
      this.logger.error(
        `Telegram long polling stopped: ${getErrorMessage(error)}`,
      );
    });
  }

  async onApplicationShutdown(): Promise<void> {
    if (this.bot?.isRunning()) {
      await this.bot.stop();
    }
  }

  private async handleUpdate(update: Update): Promise<void> {
    await this.incomingUpdateProcessor.processUpdate(
      update,
      this.telegramAdapter,
      {
        deliveryFailureMessage: 'Telegram response delivery failed.',
      },
    );
  }
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Unknown Telegram polling error';
}
