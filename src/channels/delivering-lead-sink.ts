import {
  Channel,
  DeliveryResult,
  Lead,
  LeadDeliveryContext,
  LeadDestination,
  LeadSink,
} from '@/core/domain';
import { formatLeadForManagers } from '@/core/leads';
import { toNonEmptyString } from '@/common/string-utils';

export interface LeadDeliveryTarget {
  chatId?: string;
}

export interface LeadSendResult {
  messageIds: string[];
  responseData?: Record<string, unknown>;
}

export abstract class DeliveringLeadSink<
  TBot,
  TTarget extends LeadDeliveryTarget,
> implements LeadSink {
  private readonly defaultBot: TBot | null;
  private readonly botsByToken = new Map<string, TBot>();

  protected constructor(
    readonly kind: Channel,
    defaultToken: string,
    private readonly createBot: (token: string) => TBot,
  ) {
    this.defaultBot = defaultToken ? createBot(defaultToken) : null;
  }

  async deliver(
    lead: Lead,
    destination: LeadDestination,
    context: LeadDeliveryContext,
  ): Promise<DeliveryResult> {
    const target = this.resolveTarget(destination.config);

    if (!target) {
      return this.failedResult(
        lead,
        destination,
        target,
        this.targetMissingError,
      );
    }

    const bot = this.getBot(destination.config.botToken);

    if (!bot) {
      return this.failedResult(
        lead,
        destination,
        target,
        this.botTokenMissingError,
      );
    }

    try {
      const sendResult = await this.sendLead(
        bot,
        target,
        formatLeadForManagers(lead),
        destination,
      );

      return {
        channel: this.kind,
        chatId: target.chatId,
        destinationId: destination.id,
        destinationKind: destination.kind,
        status: 'sent',
        messageIds: sendResult.messageIds,
        deliveredAt: new Date(),
        correlationId: toNonEmptyString(lead.metadata?.correlationId),
        responseData: {
          eventType: context.eventType,
          attempt: context.attempt,
          ...sendResult.responseData,
        },
      };
    } catch (error) {
      return this.failedResult(
        lead,
        destination,
        target,
        this.toDeliveryError(error),
      );
    }
  }

  protected abstract resolveTarget(
    config: Record<string, unknown>,
  ): TTarget | null;

  protected abstract get targetMissingError(): NonNullable<
    DeliveryResult['error']
  >;

  protected abstract get botTokenMissingError(): NonNullable<
    DeliveryResult['error']
  >;

  protected abstract toDeliveryError(
    error: unknown,
  ): NonNullable<DeliveryResult['error']>;

  protected abstract sendLead(
    bot: TBot,
    target: TTarget,
    text: string,
    destination: LeadDestination,
  ): Promise<LeadSendResult>;

  private getBot(tokenValue: unknown): TBot | null {
    const token = toNonEmptyString(tokenValue);

    if (!token) {
      return this.defaultBot;
    }

    const cachedBot = this.botsByToken.get(token);

    if (cachedBot) {
      return cachedBot;
    }

    const bot = this.createBot(token);
    this.botsByToken.set(token, bot);

    return bot;
  }

  private failedResult(
    lead: Lead,
    destination: LeadDestination,
    target: TTarget | null,
    error: NonNullable<DeliveryResult['error']>,
  ): DeliveryResult {
    return {
      channel: this.kind,
      chatId: target?.chatId,
      destinationId: destination.id,
      destinationKind: destination.kind,
      status: 'failed',
      messageIds: [],
      error,
      deliveredAt: new Date(),
      correlationId: toNonEmptyString(lead.metadata?.correlationId),
    };
  }
}
