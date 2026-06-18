import { Address, KitchenDetail, MenuItem, OrderDetail, OrderStatusEvent } from './models';

export function formatCurrency(amount: number, currency = 'EGP'): string {
  return `${currency} ${Math.round(amount)}`;
}

export function formatDistance(distanceKm?: number): string {
  if (distanceKm === undefined || Number.isNaN(distanceKm)) {
    return 'Nearby';
  }

  return `${distanceKm.toFixed(1)} km`;
}

export function calculateDistanceKm(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number }
): number {
  const earthRadiusKm = 6371;
  const deltaLatitude = toRadians(to.latitude - from.latitude);
  const deltaLongitude = toRadians(to.longitude - from.longitude);
  const fromLatitude = toRadians(from.latitude);
  const toLatitude = toRadians(to.latitude);

  const haversine =
    Math.sin(deltaLatitude / 2) ** 2 +
    Math.cos(fromLatitude) * Math.cos(toLatitude) * Math.sin(deltaLongitude / 2) ** 2;
  return 2 * earthRadiusKm * Math.asin(Math.sqrt(haversine));
}

export function isAddressWithinKitchenRadius(address: Address, kitchen?: KitchenDetail | null): boolean {
  if (!kitchen || !address.coordinates || kitchen.latitude === undefined || kitchen.longitude === undefined) {
    return true;
  }

  return (
    calculateDistanceKm(address.coordinates, {
      latitude: kitchen.latitude,
      longitude: kitchen.longitude,
    }) <= kitchen.deliveryRadiusKm
  );
}

export function formatDateTime(value?: string | null): string {
  if (!value) {
    return 'Tomorrow';
  }

  const date = new Date(value);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatDateLabel(value: string): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(new Date(`${value}T12:00:00`));
}

export function formatShortDate(value: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(`${value}T12:00:00`));
}

export function formatCompactDate(value: string): string {
  if (!value) {
    return 'Pick Day';
  }

  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) {
    return 'Pick Day';
  }

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function formatTimeLabel(value: string): string {
  const [hoursText = '00', minutesText = '00'] = value.split(':');
  const date = new Date();
  date.setHours(Number(hoursText), Number(minutesText), 0, 0);
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: Number(minutesText) === 0 ? undefined : '2-digit',
  }).format(date);
}

export function formatPaymentMethod(value?: string | null): string {
  if (!value) {
    return 'Cash on delivery';
  }

  const lowercaseWords = new Set(['on', 'of', 'and', 'to', 'for']);
  return value
    .split('_')
    .map((part, index) => {
      const normalized = part.toLowerCase();
      if (index > 0 && lowercaseWords.has(normalized)) {
        return normalized;
      }

      return `${normalized.slice(0, 1).toUpperCase()}${normalized.slice(1)}`;
    })
    .join(' ');
}

export function formatTimelineTime(value?: string | null): string {
  if (!value) {
    return 'Pending';
  }

  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));
}

export function filterMenuItems(items: MenuItem[], searchTerm: string): MenuItem[] {
  const search = searchTerm.trim().toLowerCase();

  if (!search) {
    return items;
  }

  return items.filter((item) => {
    const haystack = `${item.name} ${item.description || ''}`.toLowerCase();
    return haystack.includes(search);
  });
}

export function formatPhoneNumber(value?: string | null): string {
  if (!value) {
    return '';
  }

  const normalized = value.replace(/[^\d+]/g, '');

  if (!normalized.startsWith('+20')) {
    return value;
  }

  const rest = normalized.slice(3);

  if (rest.length !== 10) {
    return value;
  }

  return `+20 ${rest.slice(0, 3)} ${rest.slice(3, 6)} ${rest.slice(6)}`;
}

export function statusLabel(status: string): string {
  const labels: Record<string, string> = {
    pending: 'Placed',
    confirmed: 'Preparing',
    preparing: 'Ready to deliver',
    out_for_delivery: 'On the way',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
  };

  return labels[status] || status;
}

export function statusToneLabel(status: string): string {
  const labels: Record<string, string> = {
    pending: 'Pending',
    confirmed: 'Preparing',
    preparing: 'Preparing',
    out_for_delivery: 'On the way',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
  };

  return labels[status] || statusLabel(status);
}

export function buildStatusTimeline(order: OrderDetail): OrderStatusEvent[] {
  const baseTimeline: Array<{ key: string; note: string }> = [
    { key: 'pending', note: 'Order placed and sent to the kitchen.' },
    { key: 'confirmed', note: 'The chef accepted the order for the selected day.' },
    { key: 'preparing', note: 'Cooking and packing are underway.' },
    { key: 'out_for_delivery', note: 'The order left the kitchen and is on the way.' },
    { key: 'delivered', note: 'The meal was handed off successfully.' },
  ];

  const eventMap = new Map((order.statusEvents || []).map((event) => [event.status, event]));
  return baseTimeline.map((step, index) => {
    const existing = eventMap.get(step.key);
    const occurredAt =
      existing?.occurredAt ||
      (index === 0 ? order.placedAt : step.key === 'delivered' ? order.deliveredAt || order.placedAt : order.placedAt);

    return {
      id: existing?.id || `${order.id}-${step.key}`,
      status: step.key,
      actorRole: existing?.actorRole || null,
      note: resolveTimelineNote(existing?.note, step.note),
      occurredAt: occurredAt || order.placedAt,
    };
  });
}

export function chefStatusStepLabel(status: string): string {
  const labels: Record<string, string> = {
    pending: 'Placed',
    confirmed: 'Preparing',
    preparing: 'Ready to deliver',
    out_for_delivery: 'On the way',
    delivered: 'Delivered',
  };

  return labels[status] || statusLabel(status);
}

function resolveTimelineNote(note: string | null | undefined, fallback: string): string {
  const normalized = note?.trim();
  if (!normalized || /^order status updated by /i.test(normalized)) {
    return fallback;
  }

  return normalized;
}

function toRadians(value: number): number {
  return (value * Math.PI) / 180;
}
