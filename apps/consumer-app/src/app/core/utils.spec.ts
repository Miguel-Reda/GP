import { Address, KitchenDetail, MenuItem, OrderDetail } from './models';
import { buildStatusTimeline, filterMenuItems, formatPhoneNumber, isAddressWithinKitchenRadius } from './utils';

describe('buildStatusTimeline', () => {
  it('keeps future stages visible for active orders', () => {
    const order = {
      id: 'ord_1234',
      consumerUserId: 'user_1',
      kitchenId: 'kitchen_1',
      consumerAddressId: 'address_1',
      status: 'out_for_delivery',
      codSettlementStatus: 'pending',
      subtotalAmount: 390,
      deliveryFeeAmount: 25,
      platformFeeAmount: 15,
      finalTotalAmount: 430,
      currency: 'EGP',
      deliveryDate: '2026-04-15',
      placedAt: '2026-04-15T12:00:00.000Z',
      items: [],
      statusEvents: [],
    } as OrderDetail;

    expect(buildStatusTimeline(order).map((event) => event.status)).toEqual([
      'pending',
      'confirmed',
      'preparing',
      'out_for_delivery',
      'delivered',
    ]);
  });

  it('replaces generic backend status notes with the timeline copy', () => {
    const order = {
      id: 'ord_5678',
      consumerUserId: 'user_1',
      kitchenId: 'kitchen_1',
      consumerAddressId: 'address_1',
      status: 'confirmed',
      codSettlementStatus: 'pending',
      subtotalAmount: 390,
      deliveryFeeAmount: 25,
      platformFeeAmount: 15,
      finalTotalAmount: 430,
      currency: 'EGP',
      deliveryDate: '2026-04-15',
      placedAt: '2026-04-15T12:00:00.000Z',
      items: [],
      statusEvents: [
        {
          id: 'evt_1',
          status: 'confirmed',
          note: 'Order status updated by chef',
          occurredAt: '2026-04-15T12:10:00.000Z',
        },
      ],
    } as OrderDetail;

    expect(buildStatusTimeline(order).find((event) => event.status === 'confirmed')?.note).toBe(
      'The chef accepted the order for the selected day.'
    );
  });
});

describe('filterMenuItems', () => {
  const items: MenuItem[] = [
    {
      id: 'item_1',
      kitchenId: 'kitchen_1',
      menuCategoryId: 'category_1',
      name: 'Dessert sampler',
      description: 'Basbousa, kunafa, and pistachio bites in one box.',
      priceAmount: 145,
      currency: 'EGP',
      prepMinutes: 15,
      isAvailable: true,
      ingredients: [],
    },
    {
      id: 'item_2',
      kitchenId: 'kitchen_1',
      menuCategoryId: 'category_1',
      name: 'Basbousa slab',
      description: 'Buttery basbousa baked with coconut and syrup.',
      priceAmount: 120,
      currency: 'EGP',
      prepMinutes: 10,
      isAvailable: true,
      ingredients: [],
    },
  ];

  it('returns only menu items matching the local search text', () => {
    expect(filterMenuItems(items, 'slab').map((item) => item.name)).toEqual(['Basbousa slab']);
  });
});

describe('formatPhoneNumber', () => {
  it('formats chef phone numbers for compact CTA display', () => {
    expect(formatPhoneNumber('+201001234567')).toBe('+20 100 123 4567');
  });
});

describe('isAddressWithinKitchenRadius', () => {
  const kitchen = {
    id: 'kitchen_1',
    name: 'Kitchen',
    slug: 'kitchen',
    deliveryRadiusKm: 3,
    minimumOrderAmount: 100,
    isActive: true,
    isAcceptingOrders: true,
    latitude: 30.117134,
    longitude: 31.591062,
  } as KitchenDetail;

  it('returns true when the address is inside the kitchen delivery radius', () => {
    const address = {
      id: 'address_1',
      label: 'Home',
      recipientName: 'Ahmed',
      addressLine1: 'Street 1',
      city: 'Cairo',
      governorate: 'Cairo',
      coordinates: {
        latitude: 30.118,
        longitude: 31.592,
      },
    } as Address;

    expect(isAddressWithinKitchenRadius(address, kitchen)).toBeTrue();
  });

  it('returns false when the address is outside the kitchen delivery radius', () => {
    const address = {
      id: 'address_2',
      label: 'Far',
      recipientName: 'Ahmed',
      addressLine1: 'Street 2',
      city: 'Cairo',
      governorate: 'Cairo',
      coordinates: {
        latitude: 29.9619,
        longitude: 31.2566,
      },
    } as Address;

    expect(isAddressWithinKitchenRadius(address, kitchen)).toBeFalse();
  });
});
