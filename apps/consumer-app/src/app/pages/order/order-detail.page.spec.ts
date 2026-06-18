import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { OrderDetail } from '../../core/models';
import { OrderDetailPage } from './order-detail.page';

function buildDeliveredOrder(): OrderDetail {
  return {
    id: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
    consumerUserId: 'consumer-1',
    kitchenId: 'kitchen-1',
    consumerAddressId: 'address-1',
    status: 'delivered',
    codSettlementStatus: 'pending_collection',
    subtotalAmount: 390,
    deliveryFeeAmount: 25,
    platformFeeAmount: 15,
    finalTotalAmount: 430,
    currency: 'EGP',
    deliveryDate: '2026-04-15',
    placedAt: '2026-04-15T10:25:00.000Z',
    kitchenName: "Nana's Oven",
    chefDisplayName: 'Chef Amina',
    hasReview: false,
    items: [],
  };
}

describe('OrderDetailPage', () => {
  it('shows a review star button for delivered orders and opens the review page', async () => {
    const api = {
      getOrder: jasmine.createSpy('getOrder').and.resolveTo(buildDeliveredOrder()),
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
              paramMap: convertToParamMap({ orderId: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d' }),
            },
          },
        },
      ],
    }).compileComponents();

    const router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);

    const fixture = TestBed.createComponent(OrderDetailPage);
    fixture.componentInstance.ionViewWillEnter();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const reviewButton = fixture.nativeElement.querySelector('[aria-label="Review order"]') as HTMLButtonElement;
    expect(reviewButton).not.toBeNull();

    reviewButton.click();

    expect(router.navigate).toHaveBeenCalledWith([
      '/orders',
      '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
      'review',
    ]);
  });

  it('shows a filled review star and does not navigate when the delivered order is already reviewed', async () => {
    const api = {
      getOrder: jasmine.createSpy('getOrder').and.resolveTo({
        ...buildDeliveredOrder(),
        hasReview: true,
      }),
    };

    await TestBed.resetTestingModule().configureTestingModule({
      imports: [OrderDetailPage],
      providers: [
        provideRouter([]),
        { provide: KhaltyApiService, useValue: api },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ orderId: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d' }),
            },
          },
        },
      ],
    }).compileComponents();

    const router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);

    const fixture = TestBed.createComponent(OrderDetailPage);
    fixture.componentInstance.ionViewWillEnter();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const reviewedButton = fixture.nativeElement.querySelector('[aria-label="Order already reviewed"]') as HTMLButtonElement;
    expect(reviewedButton).not.toBeNull();
    expect(reviewedButton.getAttribute('aria-label')).toBe('Order already reviewed');

    reviewedButton.click();

    expect(router.navigate).not.toHaveBeenCalled();
  });
});
