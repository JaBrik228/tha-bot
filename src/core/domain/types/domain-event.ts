export interface DomainEvent<
  TType extends string = string,
  TPayload extends Record<string, unknown> = Record<string, unknown>,
> {
  id: string;
  type: TType;
  occurredAt: Date;
  payload: TPayload;
  correlationId?: string;
}
