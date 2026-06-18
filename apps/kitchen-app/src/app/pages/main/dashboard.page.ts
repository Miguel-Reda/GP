import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { DashboardSummary, EarningsSnapshot, PrepPlan } from '../../core/models';
import { ApiError, KhaltyApiService } from '../../core/khalty-api.service';
import { formatCurrency } from '../../core/utils';
import { PageSectionComponent } from '../../shared/page-section.component';

@Component({
  standalone: true,
  imports: [CommonModule, RouterLink, IonicModule, PageSectionComponent],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell">
        <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 18px;">
          <img src="/assets/3GPPVEPD293AZGGKDE4E663CQQ.png" alt="Khalty" style="width: 38px; height: 38px; border-radius: 19px; box-shadow: 0 10px 24px rgba(100, 15, 23, 0.14);" />
          <div>
            <div style="font-size: 18px; font-weight: 900; color: var(--khalty-title);">Dashboard</div>
            <div class="muted" style="font-size: 12px;">Insights and analytics about your kitchen</div>
          </div>
        </div>

        <div *ngIf="loading()" style="display: flex; justify-content: center; padding-top: 48px;">
          <ion-spinner name="crescent"></ion-spinner>
        </div>

        <ng-container *ngIf="summary() as data">
          <section class="hero-banner" style="margin-bottom: 14px;">
            <div class="hero-banner__inner" style="display: block;">
              <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px;">
                <div style="font-size: 12px; font-weight: 800; color: rgba(255,255,255,0.84);">REVENUE OVERVIEW</div>
                <div class="pill--ghost" style="padding: 8px 12px; border-radius: 999px;">+18%</div>
              </div>
              <div style="font-size: 26px; line-height: 1.05; font-weight: 900; color: white; margin-bottom: 16px;">
                {{ formatCurrency(revenueOverviewAmount(data)) }} this month.
              </div>
              <div class="grid-two" style="margin-bottom: 14px;">
                <div style="padding: 16px; border-radius: 24px; background: rgba(255,255,255,0.12);">
                  <div style="font-size: 12px; font-weight: 800; color: rgba(255,255,255,0.78); margin-bottom: 4px;">THIS WEEK</div>
                  <div style="font-size: 20px; font-weight: 900; color: white;">{{ formatCurrency(revenueOverviewAmount(data)) }}</div>
                </div>
                <div style="padding: 16px; border-radius: 24px; background: rgba(255,255,255,0.12);">
                  <div style="font-size: 12px; font-weight: 800; color: rgba(255,255,255,0.78); margin-bottom: 4px;">AVG ORDER</div>
                  <div style="font-size: 20px; font-weight: 900; color: white;">{{ averageOrderLabel(data) }}</div>
                </div>
              </div>
              <a routerLink="/insights/earnings" style="display: block; text-align: center; color: white; font-size: 13px; font-weight: 800;">See More</a>
            </div>
          </section>

          <section class="surface-card" style="display: block; padding: 16px; margin-bottom: 14px;">
            <div style="font-size: 18px; font-weight: 900; color: var(--khalty-title); margin-bottom: 12px;">Insights</div>
            <div class="meta-row" style="margin-bottom: 8px;"><span style="color: rgba(104,75,75,0.92);">Best seller</span><strong style="color: var(--khalty-title);">{{ bestSeller() }}</strong></div>
            <div class="meta-row" style="margin-bottom: 8px;"><span style="color: rgba(104,75,75,0.92);">Highest ticket</span><strong style="color: var(--khalty-title);">{{ highestTicket() }}</strong></div>
            <div class="meta-row"><span style="color: rgba(104,75,75,0.92);">Repeat rate</span><strong style="color: var(--khalty-title);">{{ repeatRate(data) }}%</strong></div>
          </section>

          <div class="grid-two" style="grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-bottom: 14px;">
            <article class="list-card" style="display: block; padding: 12px;">
              <div style="font-size: 14px; font-weight: 800; color: var(--khalty-title);">{{ topDishLabel(0, 'Family meal') }}</div>
              <div style="color: rgba(104,75,75,0.92); font-size: 12px;">{{ topDishCount(0, data.confirmedOrdersCount + data.preparingOrdersCount) }} orders</div>
            </article>
            <article class="list-card" style="display: block; padding: 12px;">
              <div style="font-size: 14px; font-weight: 800; color: var(--khalty-title);">{{ topDishLabel(1, 'Mixed grill') }}</div>
              <div style="color: rgba(104,75,75,0.92); font-size: 12px;">{{ topDishCount(1, data.pendingOrdersCount + data.outForDeliveryOrdersCount) }} orders</div>
            </article>
            <article class="list-card" style="display: block; padding: 12px;">
              <div style="font-size: 14px; font-weight: 800; color: var(--khalty-title);">{{ topDishLabel(2, 'Dessert tray') }}</div>
              <div style="color: rgba(104,75,75,0.92); font-size: 12px;">{{ topDishCount(2, data.deliveredOrdersCount || 0) }} orders</div>
            </article>
          </div>

          <app-page-section title="Tomorrow signals" actionLabel="See More" actionLink="/insights/prep-plan">
            <section class="surface-card" style="padding: 20px; margin-bottom: 12px; border-radius: 30px; background: rgba(255,255,255,0.86);">
              <div class="grid-two" style="align-items: end; gap: 18px;">
                <div>
                  <div style="font-size: 12px; font-weight: 800; letter-spacing: 0.4px; color: rgba(160,109,96,0.98); margin-bottom: 8px;">ORDERS</div>
                  <div style="font-size: 30px; line-height: 0.95; font-weight: 900; color: var(--khalty-title);">{{ tomorrowPlacedOrders(data) }}</div>
                </div>
                <div style="text-align: right;">
                  <div style="font-size: 12px; font-weight: 800; letter-spacing: 0.4px; color: rgba(160,109,96,0.98); margin-bottom: 8px;">EXPECTED REVENUE</div>
                  <div data-testid="tomorrow-expected-revenue" style="font-size: 30px; line-height: 0.95; font-weight: 900; color: var(--khalty-title);">{{ formatCurrency(tomorrowRevenue(data)) }}</div>
                </div>
              </div>
              <div style="font-size: 12px; font-weight: 700; color: rgba(139,108,106,0.96); margin-top: 10px;">{{ tomorrowPortionsPlaced(data) }} portions placed</div>
            </section>

            <div class="grid-two" style="gap: 12px;">
              <div class="surface-card" style="padding: 18px; border-radius: 28px; background: rgba(255,255,255,0.78);">
                <div style="font-size: 12px; font-weight: 800; letter-spacing: 0.4px; color: rgba(160,109,96,0.98); margin-bottom: 12px;">FORECASTED ORDERS</div>
                <div data-testid="tomorrow-forecast-orders" style="font-size: 30px; line-height: 0.95; font-weight: 900; color: var(--khalty-title);">{{ tomorrowForecastOrders(data) }}</div>
              </div>
              <div class="surface-card" style="padding: 18px; border-radius: 28px; background: rgba(255,255,255,0.78);">
                <div style="font-size: 12px; font-weight: 800; letter-spacing: 0.4px; color: rgba(160,109,96,0.98); margin-bottom: 12px;">FORECASTED PORTIONS</div>
                <div data-testid="tomorrow-forecast-portions" style="font-size: 30px; line-height: 0.95; font-weight: 900; color: var(--khalty-title);">{{ tomorrowForecastPortions(data) }}</div>
              </div>
            </div>
          </app-page-section>
        </ng-container>
      </div>
    </ion-content>
  `,
})
export class DashboardPage {
  private readonly api = inject(KhaltyApiService);
  private readonly router = inject(Router);

  protected readonly loading = signal(true);
  protected readonly summary = signal<DashboardSummary | null>(null);
  protected readonly earnings = signal<EarningsSnapshot | null>(null);
  protected readonly prepPlan = signal<PrepPlan | null>(null);

  ionViewWillEnter(): void {
    void this.load();
  }

  protected formatCurrency = formatCurrency;

  protected averageOrderLabel(data: DashboardSummary): string {
    if (this.earnings()?.averageOrderAmount) {
      return formatCurrency(this.earnings()!.averageOrderAmount);
    }

    const orderCount = Math.max(data.deliveredOrdersCount + data.preparingOrdersCount + data.confirmedOrdersCount, 1);
    return formatCurrency(Math.round(data.weekRevenueAmount / orderCount));
  }

  protected bestSeller(): string {
    return this.earnings()?.dishes[0]?.name || 'Family meal';
  }

  protected highestTicket(): string {
    const dishes = this.earnings()?.dishes || [];
    return [...dishes].sort((left, right) => right.revenueAmount - left.revenueAmount)[0]?.name || 'Mixed grill';
  }

  protected repeatRate(data: DashboardSummary): number {
    return data.reviewCount > 0 ? Math.max(42, Math.round(data.averageRating * 10)) : 42;
  }

  protected revenueOverviewAmount(data: DashboardSummary): number {
    return this.earnings()?.grossSalesAmount || data.weekRevenueAmount;
  }

  protected topDishLabel(index: number, fallback: string): string {
    return this.earnings()?.dishes[index]?.name || fallback;
  }

  protected topDishCount(index: number, fallback: number): number {
    return this.earnings()?.dishes[index]?.placedCount || fallback;
  }

  protected tomorrowPlacedOrders(data: DashboardSummary): number {
    return this.prepPlan()?.ordersPlaced ?? data.tomorrowSignals?.orders ?? 0;
  }

  protected tomorrowForecastOrders(data: DashboardSummary): number {
    return this.prepPlan()?.ordersForecast ?? data.tomorrowSignals?.orders ?? 0;
  }

  protected tomorrowRevenue(data: DashboardSummary): number {
    const prepPlan = this.prepPlan();
    if (prepPlan) {
      const averageOrder = Math.max(this.earnings()?.averageOrderAmount || 0, 240);
      return Math.round(prepPlan.ordersForecast * averageOrder);
    }

    return data.tomorrowSignals?.expectedRevenueAmount ?? 0;
  }

  protected tomorrowPortionsPlaced(data: DashboardSummary): number {
    return this.prepPlan()?.portionsPlaced ?? data.tomorrowSignals?.portions ?? 0;
  }

  protected tomorrowForecastPortions(data: DashboardSummary): number {
    return this.prepPlan()?.portionsForecast ?? data.tomorrowSignals?.portions ?? 0;
  }

  private async load(): Promise<void> {
    this.loading.set(true);

    try {
      const summary = await this.api.getDashboard();
      this.summary.set(summary);
      void this.api.getEarnings('week').then((earnings) => this.earnings.set(earnings)).catch(() => this.earnings.set(null));
      void this.api.getPrepPlan().then((prepPlan) => this.prepPlan.set(prepPlan)).catch(() => this.prepPlan.set(null));
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        void this.router.navigate(['/setup-kitchen']);
        return;
      }

      this.summary.set(null);
    } finally {
      this.loading.set(false);
    }
  }
}
