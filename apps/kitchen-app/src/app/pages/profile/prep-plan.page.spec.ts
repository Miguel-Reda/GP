import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { PrepPlanPage } from './prep-plan.page';

describe('PrepPlanPage', () => {
  it('shows only a shopping list error when AI shopping list generation fails', async () => {
    const api = {
      getPrepPlan: jasmine.createSpy('getPrepPlan').and.resolveTo({
        forecastDate: '2026-04-15',
        confidenceLabel: 'medium',
        ordersForecast: 18,
        ordersPlaced: 12,
        portionsForecast: 42,
        portionsPlaced: 30,
        dishes: [
          {
            menuItemId: 'menu-item-1',
            name: 'Chicken rice tray',
            predictedCount: 2,
            placedCount: 2,
            imageUrl: null,
          },
        ],
        shoppingList: [],
        shoppingListError: 'AI shopping list generation failed',
      }),
    };

    await TestBed.configureTestingModule({
      imports: [PrepPlanPage],
      providers: [provideRouter([]), { provide: KhaltyApiService, useValue: api }],
    }).compileComponents();

    const fixture = TestBed.createComponent(PrepPlanPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Chicken rice tray');
    expect(fixture.nativeElement.textContent).toContain('15 Apr · confidence medium');
    const ordersForecast = fixture.nativeElement.querySelector('[data-testid="orders-forecast-value"]') as HTMLElement | null;
    const ordersPlaced = fixture.nativeElement.querySelector('[data-testid="orders-placed-value"]') as HTMLElement | null;
    expect(ordersForecast?.textContent?.trim()).toBe('18');
    expect(ordersForecast?.style.fontSize).toBe('24px');
    expect(ordersPlaced?.textContent?.trim()).toBe('/12 placed');
    expect(ordersPlaced?.style.fontSize).toBe('12px');
    expect(fixture.nativeElement.querySelector('[data-testid="portions-forecast-value"]')?.textContent.trim()).toBe('42');
    expect(fixture.nativeElement.querySelector('[data-testid="portions-placed-value"]')?.textContent.trim()).toBe('/30 placed');
    expect(fixture.nativeElement.textContent).toContain('Shopping list unavailable');
    expect(fixture.nativeElement.textContent).toContain('AI shopping list generation failed');
    expect(fixture.nativeElement.textContent).not.toContain('Prep plan is unavailable');
  });
});
