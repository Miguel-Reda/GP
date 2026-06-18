import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { DashboardPage } from './dashboard.page';

describe('DashboardPage', () => {
  it('does not show invented tomorrow forecast values when prep plan is unavailable', async () => {
    const api = {
      getDashboard: jasmine.createSpy('getDashboard').and.resolveTo({
        pendingOrdersCount: 1,
        confirmedOrdersCount: 2,
        preparingOrdersCount: 3,
        outForDeliveryOrdersCount: 4,
        deliveredOrdersCount: 5,
        cancelledOrdersCount: 0,
        averageRating: 4.8,
        reviewCount: 9,
        todayRevenueAmount: 120,
        weekRevenueAmount: 420,
        pendingCodAmount: 0,
        currency: 'EGP',
        generatedAt: '2026-05-06T10:00:00.000Z',
      }),
      getEarnings: jasmine.createSpy('getEarnings').and.resolveTo(null),
      getPrepPlan: jasmine.createSpy('getPrepPlan').and.rejectWith(new Error('unavailable')),
    };

    await TestBed.configureTestingModule({
      imports: [DashboardPage],
      providers: [provideRouter([]), { provide: KhaltyApiService, useValue: api }],
    }).compileComponents();

    const fixture = TestBed.createComponent(DashboardPage);
    fixture.componentInstance.ionViewWillEnter();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(text).toContain('FORECASTED ORDERS');
    expect(fixture.nativeElement.querySelector('[data-testid="tomorrow-forecast-orders"]')?.textContent.trim()).toBe('0');
    expect(fixture.nativeElement.querySelector('[data-testid="tomorrow-forecast-portions"]')?.textContent.trim()).toBe('0');
    expect(fixture.nativeElement.querySelector('[data-testid="tomorrow-expected-revenue"]')?.textContent.trim()).toBe('EGP 0');
  });
});
