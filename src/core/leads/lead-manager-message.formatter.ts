import { Lead, LeadType } from '@/core/domain';

const LEAD_TITLES: Record<LeadType, string> = {
  reservation: 'Reservation',
  feedback: 'Feedback',
  promo: 'Promo',
};

export function formatLeadForManagers(lead: Lead): string {
  const title = LEAD_TITLES[lead.type ?? 'reservation'];
  const lines = [
    `Новый ${title.toLowerCase()} лид`,
    '',
    'Lead',
    `ID: ${lead.id}`,
    `Created: ${formatDate(lead.createdAt)}`,
    `Channel: ${formatChannel(lead.channel)}`,
    `User ID: ${lead.externalUserId}`,
    `Username: ${formatUsername(lead.username)}`,
    '',
    ...formatContact(lead),
    '',
    ...formatDetails(lead),
  ];

  return lines.filter((line, index, all) => {
    return line !== '' || all[index - 1] !== '';
  }).join('\n');
}

function formatContact(lead: Lead): string[] {
  const lines = ['Contact'];

  lines.push(`Name: ${lead.name ?? 'not provided'}`);
  lines.push(`Phone: ${lead.phone ?? 'not provided'}`);
  lines.push(`Email: ${lead.email ?? 'not provided'}`);

  return lines;
}

function formatDetails(lead: Lead): string[] {
  if (lead.type === 'feedback') {
    return [
      'Feedback',
      `Message: ${formatValue(lead.payload?.feedbackText)}`,
    ];
  }

  if (lead.type === 'promo') {
    return [
      'Promo',
      `Code: ${formatValue(lead.payload?.promoCode)}`,
      `Original input: ${formatValue(lead.payload?.originalPromoCode)}`,
    ];
  }

  return [
    'Reservation',
    `Date/time: ${formatValue(lead.payload?.dateTimeRaw)}`,
    `Guests: ${formatValue(lead.payload?.guestCount)}`,
    `Contact from user: ${formatValue(lead.payload?.contactRaw)}`,
    `Normalized phone: ${formatValue(lead.payload?.normalizedPhone)}`,
  ];
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined || value === '') {
    return 'not provided';
  }

  if (typeof value === 'string' || typeof value === 'number') {
    return String(value);
  }

  if (typeof value === 'boolean') {
    return value ? 'yes' : 'no';
  }

  return JSON.stringify(value);
}

function formatChannel(channel: Lead['channel']): string {
  return channel.toUpperCase();
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('ru-RU', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Europe/Moscow',
  }).format(date);
}

function formatUsername(value: string | undefined): string {
  const username = value?.trim();

  if (!username) {
    return '';
  }

  return username.startsWith('@') ? username : `@${username}`;
}
