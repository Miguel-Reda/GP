import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { ChefOrdersListItem } from '../../core/models';
import { DeliveryPage } from './delivery.page';

function buildOrder(id: string, status: string, consumerName: string): ChefOrdersListItem {
  return {
    id,
    consumerName,
    status,
    deliveryAddressLine1: `${consumerName} address`,
    deliveryDistanceKm: 1,
    itemsSummary: [],
    totalAmount: 100,
    deliveryDate: '2026-05-02',
  };
}

describe('DeliveryPage', () => {
  it('preserves backend delivery route order when rendering orders', async () => {
    const api = {
      getDeliveryBoard: jasmine.createSpy('getDeliveryBoard').and.resolveTo({
        nextStopName: 'First stop',
        nextStopDistanceKm: 1,
        readyCount: 2,
        deliveredCount: 1,
        orders: [
          buildOrder('order-out', 'out_for_delivery', 'First stop'),
          buildOrder('order-pending', 'pending', 'Pending stop'),
          buildOrder('order-preparing', 'preparing', 'Second stop'),
          buildOrder('order-delivered', 'delivered', 'Delivered stop'),
        ],
      }),
    };

    await TestBed.configureTestingModule({
      imports: [DeliveryPage],
      providers: [provideRouter([]), { provide: KhaltyApiService, useValue: api }],
    }).compileComponents();

    const fixture = TestBed.createComponent(DeliveryPage);
    fixture.componentInstance.ionViewWillEnter();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const cards = Array.from(fixture.nativeElement.querySelectorAll('article')) as HTMLElement[];

    expect(cards.map((card) => card.textContent || '')).toEqual([
      jasmine.stringContaining('First stop'),
      jasmine.stringContaining('Pending stop'),
      jasmine.stringContaining('Second stop'),
      jasmine.stringContaining('Delivered stop'),
    ]);
  });
});
