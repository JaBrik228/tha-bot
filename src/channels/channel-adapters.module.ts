import { Module } from '@nestjs/common';

import { TelegramModule } from './telegram/telegram.module';

/*
 * Channel adapters belong here.
 *
 * Future Telegram, MAX, VK, or other SDK integrations must convert platform
 * updates into IncomingEvent and render BotResponse back to the platform.
 * Scenario handlers and core services must stay platform-agnostic.
 */
@Module({
  imports: [TelegramModule],
})
export class ChannelAdaptersModule {}
