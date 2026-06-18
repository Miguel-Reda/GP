import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { OrderDetail } from '../../core/models';
import { OrderDetailPage } from './order-detail.page';

describe('OrderDetailPage', () => {
  beforeEach(() => {
    jasmine.getEnv().allowRespy(true);
  });

  it('initializes the delivery map after the first order load', async () => {
    const order: OrderDetail = {
      id: 'd4bc4698-3717-41af-9e8c-75f2dcd9d001',
      status: 'pending',
      consumerName: 'Halim Samy',
      consumerPhoneNumber: '+201001234567',
      deliveryAddressLine1: '12 Street, Cairo',
      deliveryDistanceKm: 3.4,
      paymentMethod: 'cash',
      subtotalAmount: 240,
      deliveryFeeAmount: 35,
      finalTotalAmount: 275,
      items: [
        {
          id: 'item-1',
          name: 'Molokhia',
          quantity: 1,
          totalAmount: 240,
          imageUrl: null,
        },
      ],
      deliveryAddress: {
        id: 'address-1',
        label: 'Home',
        recipientName: 'Halim Samy',
        addressLine1: '12 Street, Cairo',
        city: 'Cairo',
        governorate: 'Cairo',
        coordinates: {
          latitude: 30.0444,
          longitude: 31.2357,
        },
      },
    };
    const api = {
      getOrderDetail: jasmine.createSpy('getOrderDetail').and.resolveTo(order),
      updateOrderStatus: jasmine.createSpy('updateOrderStatus'),
    };
    await TestBed.configureTestingModule({
      imports: [OrderDetailPage],
      providers: [
        provideRouter([]),
        { provide: KhaltyApiService, useValue: api },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({
                orderId: order.id,
              }),
            },
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(OrderDetailPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(api.getOrderDetail).toHaveBeenCalledWith(order.id);
    expect(fixture.nativeElement.querySelector('.delivery-map')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.leaflet-container')).not.toBeNull();
    expect((fixture.componentInstance as any).map).toBeDefined();
  });

  it('does not queue map initialization repeatedly while a map init is in flight', async () => {
    const order: OrderDetail = {
      id: 'd4bc4698-3717-41af-9e8c-75f2dcd9d002',
      status: 'pending',
      consumerName: 'Halim Samy',
      consumerPhoneNumber: '+201001234567',
      deliveryAddressLine1: '12 Street, Cairo',
      deliveryDistanceKm: 3.4,
      paymentMethod: 'cash',
      subtotalAmount: 240,
      deliveryFeeAmount: 35,
      finalTotalAmount: 275,
      items: [
        {
          id: 'item-1',
          name: 'Molokhia',
          quantity: 1,
          totalAmount: 240,
          imageUrl: null,
        },
      ],
      deliveryAddress: {
        id: 'address-1',
        label: 'Home',
        recipientName: 'Halim Samy',
        addressLine1: '12 Street, Cairo',
        city: 'Cairo',
        governorate: 'Cairo',
        coordinates: {
          latitude: 30.0444,
          longitude: 31.2357,
        },
      },
    };
    const api = {
      getOrderDetail: jasmine.createSpy('getOrderDetail').and.resolveTo(order),
      updateOrderStatus: jasmine.createSpy('updateOrderStatus'),
    };
    let resolveInitialization: (() => void) | undefined;
    const initializeMapSpy = spyOn<any>(OrderDetailPage.prototype, 'initializeMap').and.callFake(function (this: any) {
      this.mapInitializing = true;
      return new Promise<void>((resolve) => {
        resolveInitialization = () => {
          this.mapInitializing = false;
          resolve();
        };
      });
    });

    await TestBed.resetTestingModule().configureTestingModule({
      imports: [OrderDetailPage],
      providers: [
        provideRouter([]),
        { provide: KhaltyApiService, useValue: api },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({
                orderId: order.id,
              }),
            },
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(OrderDetailPage);
    fixture.detectChanges();
    await Promise.resolve();
    fixture.detectChanges();
    await Promise.resolve();
    fixture.detectChanges();
    await Promise.resolve();

    expect(initializeMapSpy.calls.count()).toBe(1);

    resolveInitialization?.();
    await fixture.whenStable();
  });
});
