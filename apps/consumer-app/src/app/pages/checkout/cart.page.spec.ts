import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { CartStateService } from '../../core/cart-state.service';
import { CheckoutDraftService } from '../../core/checkout-draft.service';
import { CurrentAddressService } from '../../core/current-address.service';
import { ApiError, KhaltyApiService } from '../../core/khalty-api.service';
import { Address, KitchenDetail } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { CartPage } from './cart.page';

describe('CartPage', () => {
  it('prefers the home-selected address and disables addresses outside the kitchen delivery radius', async () => {
    const addresses: Address[] = [
      {
        id: '11111111-1111-1111-1111-111111111111',
        label: 'Home',
        recipientName: 'Ahmed',
        addressLine1: 'Street 1',
        city: 'Cairo',
        governorate: 'Cairo',
        coordinates: {
          latitude: 30.117134,
          longitude: 31.591062,
        },
      },
      {
        id: '22222222-2222-2222-2222-222222222222',
        label: 'Far',
        recipientName: 'Ahmed',
        addressLine1: 'Street 2',
        city: 'Giza',
        governorate: 'Giza',
        coordinates: {
          latitude: 29.9619,
          longitude: 31.2566,
        },
      },
    ];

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

    await TestBed.configureTestingModule({
      imports: [CartPage],
      providers: [
        provideRouter([]),
        {
          provide: KhaltyApiService,
          useValue: {
            listAddresses: jasmine.createSpy('listAddresses').and.resolveTo(addresses),
            getKitchen: jasmine.createSpy('getKitchen').and.resolveTo(kitchen),
          },
        },
        {
          provide: CartStateService,
          useValue: {
            cart: signal({
              id: 'cart_1',
              consumerUserId: 'consumer_1',
              kitchenId: 'kitchen_1',
              kitchenName: 'Kitchen',
            cartVersion: 1,
            items: [
              {
                menuItemId: 'item-1',
                itemName: 'Mixed grill tray',
                unitPriceAmount: 220,
                quantity: 1,
              },
            ],
            subtotalAmount: 0,
            currency: 'EGP',
          }).asReadonly(),
            refresh: jasmine.createSpy('refresh').and.resolveTo(undefined),
          },
        },
        {
          provide: CurrentAddressService,
          useValue: {
            selectedAddressId: signal(addresses[0].id).asReadonly(),
            resolveSelectedAddressId: jasmine.createSpy('resolveSelectedAddressId').and.returnValue(addresses[0].id),
          },
        },
        {
          provide: CheckoutDraftService,
          useValue: {
            draft: jasmine.createSpy('draft').and.returnValue({
              consumerAddressId: addresses[1].id,
            }),
            setDraft: jasmine.createSpy('setDraft'),
          },
        },
        {
          provide: ToastService,
          useValue: {
            show: jasmine.createSpy('show').and.resolveTo(undefined),
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(CartPage);
    await fixture.whenStable();

    expect(fixture.componentInstance.selectedAddressId()).toBe(addresses[0].id);
    expect(fixture.componentInstance.isAddressDisabled(addresses[0])).toBeFalse();
    expect(fixture.componentInstance.isAddressDisabled(addresses[1])).toBeTrue();
  });

  it('redirects away from the cart when there are no basket items', async () => {
    await TestBed.configureTestingModule({
      imports: [CartPage],
      providers: [
        provideRouter([]),
        {
          provide: KhaltyApiService,
          useValue: {
            listAddresses: jasmine.createSpy('listAddresses').and.resolveTo([]),
            getKitchen: jasmine.createSpy('getKitchen').and.resolveTo(null),
          },
        },
        {
          provide: CartStateService,
          useValue: {
            cart: signal(null).asReadonly(),
            refresh: jasmine.createSpy('refresh').and.resolveTo(undefined),
          },
        },
        {
          provide: CurrentAddressService,
          useValue: {
            selectedAddressId: signal('').asReadonly(),
            resolveSelectedAddressId: jasmine.createSpy('resolveSelectedAddressId').and.returnValue(''),
          },
        },
        {
          provide: CheckoutDraftService,
          useValue: {
            draft: jasmine.createSpy('draft').and.returnValue(null),
            setDraft: jasmine.createSpy('setDraft'),
          },
        },
        {
          provide: ToastService,
          useValue: {
            show: jasmine.createSpy('show').and.resolveTo(undefined),
          },
        },
      ],
    }).compileComponents();

    const router = TestBed.inject(Router);
    spyOn(router, 'navigateByUrl').and.returnValue(Promise.resolve(true));

    const fixture = TestBed.createComponent(CartPage);
    await fixture.whenStable();

    expect(router.navigateByUrl).toHaveBeenCalledWith('/home', { replaceUrl: true });
  });

  it('disables checkout when orders are closed for the selected day', async () => {
    const addresses: Address[] = [
      {
        id: '11111111-1111-1111-1111-111111111111',
        label: 'Home',
        recipientName: 'Ahmed',
        addressLine1: 'Street 1',
        city: 'Cairo',
        governorate: 'Cairo',
        coordinates: {
          latitude: 30.117134,
          longitude: 31.591062,
        },
      },
    ];

    await TestBed.configureTestingModule({
      imports: [CartPage],
      providers: [
        provideRouter([]),
        {
          provide: KhaltyApiService,
          useValue: {
            listAddresses: jasmine.createSpy('listAddresses').and.resolveTo(addresses),
            getKitchen: jasmine.createSpy('getKitchen').and.resolveTo({
              id: 'kitchen_1',
              name: 'Kitchen',
              slug: 'kitchen',
              deliveryRadiusKm: 3,
              minimumOrderAmount: 100,
              isActive: true,
              isAcceptingOrders: true,
              latitude: 30.117134,
              longitude: 31.591062,
            }),
            quote: jasmine.createSpy('quote').and.rejectWith(new ApiError('Orders for this day are closed', 409)),
          },
        },
        {
          provide: CartStateService,
          useValue: {
            cart: signal({
              id: 'cart_1',
              consumerUserId: 'consumer_1',
              kitchenId: 'kitchen_1',
              kitchenName: 'Kitchen',
              cartVersion: 1,
              items: [
                {
                  menuItemId: 'item-1',
                  itemName: 'Mixed grill tray',
                  unitPriceAmount: 220,
                  quantity: 1,
                },
              ],
              subtotalAmount: 220,
              currency: 'EGP',
            }).asReadonly(),
            refresh: jasmine.createSpy('refresh').and.resolveTo(undefined),
          },
        },
        {
          provide: CurrentAddressService,
          useValue: {
            selectedAddressId: signal(addresses[0].id).asReadonly(),
            resolveSelectedAddressId: jasmine.createSpy('resolveSelectedAddressId').and.returnValue(addresses[0].id),
          },
        },
        {
          provide: CheckoutDraftService,
          useValue: {
            draft: jasmine.createSpy('draft').and.returnValue(null),
            setDraft: jasmine.createSpy('setDraft'),
          },
        },
        {
          provide: ToastService,
          useValue: {
            show: jasmine.createSpy('show').and.resolveTo(undefined),
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(CartPage);
    await fixture.whenStable();

    expect(fixture.componentInstance.dayClosedMessage()).toContain('Orders are closed');
    expect(fixture.componentInstance.canContinueToCheckout()).toBeFalse();
  });

  it('clamps an old saved delivery date to tomorrow', async () => {
    const addresses: Address[] = [
      {
        id: '11111111-1111-1111-1111-111111111111',
        label: 'Home',
        recipientName: 'Ahmed',
        addressLine1: 'Street 1',
        city: 'Cairo',
        governorate: 'Cairo',
        coordinates: {
          latitude: 30.117134,
          longitude: 31.591062,
        },
      },
    ];

    await TestBed.configureTestingModule({
      imports: [CartPage],
      providers: [
        provideRouter([]),
        {
          provide: KhaltyApiService,
          useValue: {
            listAddresses: jasmine.createSpy('listAddresses').and.resolveTo(addresses),
            getKitchen: jasmine.createSpy('getKitchen').and.resolveTo({
              id: 'kitchen_1',
              name: 'Kitchen',
              slug: 'kitchen',
              deliveryRadiusKm: 3,
              minimumOrderAmount: 100,
              isActive: true,
              isAcceptingOrders: true,
              latitude: 30.117134,
              longitude: 31.591062,
            }),
            quote: jasmine.createSpy('quote').and.resolveTo({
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
              ],
            }),
          },
        },
        {
          provide: CartStateService,
          useValue: {
            cart: signal({
              id: 'cart_1',
              consumerUserId: 'consumer_1',
              kitchenId: 'kitchen_1',
              kitchenName: 'Kitchen',
              cartVersion: 1,
              items: [
                {
                  menuItemId: 'item-1',
                  itemName: 'Mixed grill tray',
                  unitPriceAmount: 220,
                  quantity: 1,
                },
              ],
              subtotalAmount: 220,
              currency: 'EGP',
            }).asReadonly(),
            refresh: jasmine.createSpy('refresh').and.resolveTo(undefined),
          },
        },
        {
          provide: CurrentAddressService,
          useValue: {
            selectedAddressId: signal(addresses[0].id).asReadonly(),
            resolveSelectedAddressId: jasmine.createSpy('resolveSelectedAddressId').and.returnValue(addresses[0].id),
          },
        },
        {
          provide: CheckoutDraftService,
          useValue: {
            draft: jasmine.createSpy('draft').and.returnValue({
              consumerAddressId: addresses[0].id,
              deliveryDate: '2000-01-01',
            }),
            setDraft: jasmine.createSpy('setDraft'),
          },
        },
        {
          provide: ToastService,
          useValue: {
            show: jasmine.createSpy('show').and.resolveTo(undefined),
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(CartPage);
    await fixture.whenStable();

    expect(fixture.componentInstance.deliveryDate()).toBe(fixture.componentInstance.tomorrowDate());
  });
});
