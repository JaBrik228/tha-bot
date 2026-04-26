import { Injectable } from '@nestjs/common';

import {
  DeliveryResult,
  Lead,
  LeadDeliveryContext,
  LeadDestination,
  LeadSink,
} from '@/core/domain';
import { formatLeadForManagers } from '@/core/leads';

@Injectable()
export class WebhookLeadSink implements LeadSink {
  readonly kind = 'webhook';

  async deliver(
    lead: Lead,
    destination: LeadDestination,
    context: LeadDeliveryContext,
  ): Promise<DeliveryResult> {
    const url = getString(destination.config.url);

    if (!url) {
      return this.failedResult(lead, destination, {
        code: 'WEBHOOK_URL_MISSING',
        message: 'Webhook destination config must include a url.',
      });
    }

    const method = getString(destination.config.method)?.toUpperCase() ?? 'POST';
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      getPositiveNumber(destination.config.timeoutMs) ?? 10_000,
    );

    try {
      const response = await fetch(url, {
        method,
        headers: {
          'content-type': 'application/json',
          ...getStringRecord(destination.config.headers),
        },
        body: JSON.stringify({
          eventType: context.eventType,
          lead: serializeLead(lead),
          message: formatLeadForManagers(lead),
          destination: {
            id: destination.id,
            kind: destination.kind,
            name: destination.name,
          },
          attempt: context.attempt,
          jobId: context.jobId,
        }),
        signal: controller.signal,
      });
      const responseBody = await response.text();
      const responseData = {
        statusCode: response.status,
        statusText: response.statusText,
        body: truncate(responseBody),
      };

      if (!response.ok) {
        return this.failedResult(lead, destination, {
          code: 'WEBHOOK_HTTP_ERROR',
          message: `Webhook returned HTTP ${response.status}.`,
          details: responseData,
        });
      }

      return {
        destinationId: destination.id,
        destinationKind: destination.kind,
        status: 'sent',
        messageIds: getMessageIds(response),
        deliveredAt: new Date(),
        correlationId: getString(lead.metadata?.correlationId),
        responseData,
      };
    } catch (error) {
      return this.failedResult(lead, destination, {
        code: 'WEBHOOK_DELIVERY_FAILED',
        message: error instanceof Error ? error.message : 'Webhook delivery failed.',
      });
    } finally {
      clearTimeout(timeout);
    }
  }

  private failedResult(
    lead: Lead,
    destination: LeadDestination,
    error: NonNullable<DeliveryResult['error']>,
  ): DeliveryResult {
    return {
      destinationId: destination.id,
      destinationKind: destination.kind,
      status: 'failed',
      messageIds: [],
      error,
      deliveredAt: new Date(),
      correlationId: getString(lead.metadata?.correlationId),
    };
  }
}

function serializeLead(lead: Lead): Record<string, unknown> {
  return {
    id: lead.id,
    type: lead.type,
    status: lead.status,
    channel: lead.channel,
    externalUserId: lead.externalUserId,
    name: lead.name,
    phone: lead.phone,
    email: lead.email,
    payload: lead.payload,
    metadata: lead.metadata,
    createdAt: lead.createdAt.toISOString(),
    updatedAt: lead.updatedAt.toISOString(),
  };
}

function getString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() !== ''
    ? value.trim()
    : undefined;
}

function getPositiveNumber(value: unknown): number | undefined {
  return typeof value === 'number' && value > 0 ? value : undefined;
}

function getStringRecord(value: unknown): Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }

  return Object.entries(value).reduce<Record<string, string>>(
    (headers, [key, headerValue]) => {
      if (typeof headerValue === 'string') {
        headers[key] = headerValue;
      }

      return headers;
    },
    {},
  );
}

function getMessageIds(response: Response): string[] {
  const requestId =
    response.headers.get('x-request-id') ??
    response.headers.get('x-correlation-id');

  return requestId ? [requestId] : [];
}

function truncate(value: string, maxLength = 2_000): string {
  return value.length > maxLength ? `${value.slice(0, maxLength)}...` : value;
}
