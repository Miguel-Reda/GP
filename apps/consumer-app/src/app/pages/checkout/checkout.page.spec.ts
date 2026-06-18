import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { CartStateService } from '../../core/cart-state.service';
import { CheckoutDraftService } from '../../core/checkout-draft.service';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { CheckoutPage } from './checkout.page';

describe('CheckoutPage', () => {
  it('replaces the basket with available items before placing a partial order', async () => {
    const cartState = {
      cart: signal({
        id: 'cart_1',
        consumerUserId: 'consumer_1',
        kitchenId: 'kitchen_1',
        kitchenName: 'Kitchen',
        cartVersion: 2,
        items: [
          {
            menuItemId: 'item-1',
            itemName: 'Mixed grill tray',
            unitPriceAmount: 220,
            quantity: 1,
            imageUrl: 'https://example.com/a.png',
          },
          {
            menuItemId: 'item-2',
            itemName: 'Mahshi box',
            unitPriceAmount: 170,
            quantity: 1,
            imageUrl: 'https://example.com/b.png',
          },
        ],
        subtotalAmount: 390,
        currency: 'EGP',
      }),
      ensureLoaded: jasmine.createSpy('ensureLoaded').and.resolveTo({
        id: 'cart_1',
        consumerUserId: 'consumer_1',
        kitchenId: 'kitchen_1',
        kitchenName: 'Kitchen',
        cartVersion: 2,
        items: [
          { menuItemId: 'item-1', itemName: 'Mixed grill tray', unitPriceAmount: 220, quantity: 1 },
          { menuItemId: 'item-2', itemName: 'Mahshi box', unitPriceAmount: 170, quantity: 1 },
        ],
        subtotalAmount: 390,
        currency: 'EGP',
      }),
      replaceItems: jasmine.createSpy('replaceItems').and.resolveTo({
        id: 'cart_1',
        consumerUserId: 'consumer_1',
        kitchenId: 'kitchen_1',
        kitchenName: 'Kitchen',
        cartVersion: 3,
        items: [{ menuItemId: 'item-1', itemName: 'Mixed grill tray', unitPriceAmount: 220, quantity: 1 }],
        subtotalAmount: 220,
        currency: 'EGP',
      }),
      setCart: jasmine.createSpy('setCart'),
    };

    const api = {
      quote: jasmine
        .createSpy('quote')
        .and.resolveTo({
          quoteHash: 'quote-1',
          pricingVersion: 1,
          orderWindowOpen: true,
          canPlaceOrder: true,
          subtotalAmount: 220,
          deliveryFeeAmount: 25,
          platformFeeAmount: 15,
          finalTotalAmount: 260,
          currency: 'EGP',
          distanceKm: 2,
          estimatedDeliveryMinutes: 30,
          degraded: false,
          calculatedAt: '2026-04-28T00:00:00.000Z',
          expiresAt: '2026-04-28T00:10:00.000Z',
          items: [
            {
              menuItemId: 'item-1',
              itemName: 'Mixed grill tray',
              unitPriceAmount: 220,
              requestedQuantity: 1,
              availableQuantity: 1,
              isSoldOut: false,
            },
            {
              menuItemId: 'item-2',
              itemName: 'Mahshi box',
              unitPriceAmount: 170,
              requestedQuantity: 1,
              availableQuantity: 0,
              isSoldOut: true,
            },
          ],
        })
        .withArgs({
          kitchenId: 'kitchen_1',
          consumerAddressId: 'address-1',
          cartVersion: 3,
          deliveryDate: '2026-04-29',
          items: [{ menuItemId: 'item-1', quantity: 1 }],
        })
        .and.resolveTo({
          quoteHash: 'quote-2',
          pricingVersion: 1,
          orderWindowOpen: true,
          canPlaceOrder: true,
          subtotalAmount: 220,
          deliveryFeeAmount: 25,
          platformFeeAmount: 15,
          finalTotalAmount: 260,
          currency: 'EGP',
          distanceKm: 2,
          estimatedDeliveryMinutes: 30,
          degraded: false,
          calculatedAt: '2026-04-28T00:01:00.000Z',
          expiresAt: '2026-04-28T00:11:00.000Z',
          items: [
            {
              menuItemId: 'item-1',
              itemName: 'Mixed grill tray',
              unitPriceAmount: 220,
              requestedQuantity: 1,
              availableQuantity: 1,
              isSoldOut: false,
            },
          ],
        }),
      placeOrder: jasmine.createSpy('placeOrder').and.resolveTo({ id: 'order-1' }),
    };

    await TestBed.configureTestingModule({
      imports: [CheckoutPage],
      providers: [
        provideRouter([]),
        { provide: CartStateService, useValue: cartState },
        {
          provide: CheckoutDraftService,
          useValue: {
            draft: jasmine.createSpy('draft').and.returnValue({
              consumerAddressId: 'address-1',
              deliveryDate: '2026-04-29',
            }),
            setDraft: jasmine.createSpy('setDraft'),
          },
        },
        { provide: KhaltyApiService, useValue: api },
      ],
    }).compileComponents();

    const router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.returnValue(Promise.resolve(true));

    const fixture = TestBed.createComponent(CheckoutPage);
    await fixture.whenStable();

    await fixture.componentInstance.placeOrder();

    expect(cartState.replaceItems).toHaveBeenCalledWith({
      kitchenId: 'kitchen_1',
      items: [{ menuItemId: 'item-1', quantity: 1 }],
    });
    expect(api.placeOrder).toHaveBeenCalledWith(
      jasmine.objectContaining({
        kitchenId: 'kitchen_1',
        cartVersion: 3,
        quoteHash: 'quote-2',
      })
    );
  });
});
