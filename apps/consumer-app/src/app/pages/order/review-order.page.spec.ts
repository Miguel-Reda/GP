import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { OrderDetail } from '../../core/models';
import { ReviewOrderPage } from './review-order.page';

function buildOrder(): OrderDetail {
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
    deliveredAt: '2026-04-15T11:30:00.000Z',
    kitchenName: "Nana's Oven",
    chefDisplayName: 'Chef Amina',
    paymentMethod: 'cash_on_delivery',
    items: [
      {
        menuItemId: '1a30f778-068c-4990-b5a0-d4aab24196e2',
        itemName: 'Mixed grill tray',
        unitPriceAmount: 220,
        quantity: 1,
        lineTotalAmount: 220,
      },
    ],
  };
}

describe('ReviewOrderPage', () => {
  it('submits chef rating, feedback tags, dish ratings, and note', async () => {
    const api = {
      getOrder: jasmine.createSpy('getOrder').and.resolveTo(buildOrder()),
      createOrderReview: jasmine.createSpy('createOrderReview').and.resolveTo({
        id: '67658978-f854-42ef-b5ea-cc7dce1b5d07',
      }),
    };

    await TestBed.configureTestingModule({
      imports: [ReviewOrderPage],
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

    const fixture = TestBed.createComponent(ReviewOrderPage);
    fixture.detectChanges();
    await fixture.whenStable();

    fixture.componentInstance.setChefRating(5);
    fixture.componentInstance.toggleFeedbackTag('Warm delivery');
    fixture.componentInstance.setItemRating('1a30f778-068c-4990-b5a0-d4aab24196e2', 4);
    fixture.componentInstance.comment = 'Food arrived warm and packed neatly.';
    await fixture.componentInstance.submitReview();

    expect(api.createOrderReview).toHaveBeenCalledWith('86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d', {
      orderId: '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d',
      chefRating: 5,
      feedbackTags: ['Warm delivery'],
      itemRatings: [
        {
          menuItemId: '1a30f778-068c-4990-b5a0-d4aab24196e2',
          rating: 4,
        },
      ],
      comment: 'Food arrived warm and packed neatly.',
    });
    expect(router.navigate).toHaveBeenCalledWith(['/orders', '86a86d7a-462c-4bc9-8f2f-c069d1a2dc3d']);
  });
});
