import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { EarningsSnapshot } from '../../core/models';
import { formatCurrency } from '../../core/utils';

@Component({
  standalone: true,
  imports: [CommonModule, RouterLink, IonicModule],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell consumer-shell--tight">
        <div class="meta-row" style="margin-bottom: 18px;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <a routerLink="/dashboard" class="icon-button" aria-label="Go back">
              <ion-icon name="chevron-back-outline"></ion-icon>
            </a>
            <div>
              <div style="font-size: 18px; color: var(--khalty-title);">Earnings</div>
              <div class="muted" style="font-size: 14px;">Track kitchen revenue</div>
            </div>
          </div>
        </div>

        <div class="grid-two" style="grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-bottom: 16px;">
          <button *ngFor="let option of periods" type="button" class="pill" [class.is-active]="period() === option" (click)="setPeriod(option)">{{ periodLabel(option) }}</button>
        </div>

        <section *ngIf="snapshot() as data" class="hero-banner" style="margin-bottom: 14px;">
          <div class="hero-banner__inner" style="display: block;">
            <div class="meta-row" style="margin-bottom: 12px;">
              <div style="font-size: 12px; font-weight: 800; color: rgba(255,255,255,0.84);">NET PROFITS</div>
              <div class="pill--ghost">+12%</div>
            </div>
            <div style="font-size: 24px; font-weight: 900; color: white; margin-bottom: 16px;">{{ formatCurrency(data.netProfitAmount) }}</div>
            <div class="grid-two" style="grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px;">
              <div style="padding: 14px; border-radius: 22px; background: rgba(255,255,255,0.12); color: white;">
                <div style="font-size: 12px; font-weight: 800; color: rgba(255,255,255,0.82);">GROSS</div>
                <div style="font-size: 18px; font-weight: 900;">{{ formatCurrency(data.grossSalesAmount) }}</div>
              </div>
              <div style="padding: 14px; border-radius: 22px; background: rgba(255,255,255,0.12); color: white;">
                <div style="font-size: 12px; font-weight: 800; color: rgba(255,255,255,0.82);">ORDERS</div>
                <div style="font-size: 18px; font-weight: 900;">{{ data.ordersCount }}</div>
              </div>
              <div style="padding: 14px; border-radius: 22px; background: rgba(255,255,255,0.12); color: white;">
                <div style="font-size: 12px; font-weight: 800; color: rgba(255,255,255,0.82);">AVG ORDER</div>
                <div style="font-size: 18px; font-weight: 900;">{{ formatCurrency(data.averageOrderAmount) }}</div>
              </div>
            </div>
          </div>
        </section>

        <section *ngIf="snapshot() as data" class="list-card" style="display: block; padding: 16px; margin-bottom: 14px;">
          <div style="font-size: 18px; font-weight: 900; color: var(--khalty-title); margin-bottom: 14px;">Fee breakdown</div>
          <div class="meta-row" style="margin-bottom: 10px;"><span class="muted">Gross sales</span><strong style="color: var(--khalty-title);">{{ formatCurrency(data.grossSalesAmount) }}</strong></div>
          <div class="meta-row" style="margin-bottom: 10px;"><span class="muted">Khalty platform fee</span><strong style="color: var(--khalty-title);">- {{ formatCurrency(data.platformFeeAmount) }}</strong></div>
          <div class="meta-row"><span class="muted">Delivery support</span><strong style="color: var(--khalty-title);">- {{ formatCurrency(data.deliverySupportAmount) }}</strong></div>
        </section>

        <section *ngIf="snapshot() as data" class="list-card" style="display: block; padding: 16px;">
          <div style="font-size: 18px; font-weight: 900; color: var(--khalty-title); margin-bottom: 14px;">Dish revenue</div>
          <div *ngFor="let dish of data.dishes; let last = last">
            <div class="meta-row">
              <div style="display: flex; align-items: center; gap: 12px;">
                <img [src]="dish.imageUrl || placeholderImage" alt="" class="thumb-image--small" />
                <div>
                  <div style="font-size: 16px; font-weight: 800; color: var(--khalty-title);">{{ dish.name }}</div>
                  <div class="muted" style="font-size: 14px;">{{ dish.placedCount }} placed · {{ dish.deliveredCount }} delivered</div>
                </div>
              </div>
              <div style="font-size: 18px; font-weight: 900; color: var(--khalty-title);">{{ formatCurrency(dish.revenueAmount) }}</div>
            </div>
            <div *ngIf="!last" class="divider" style="margin: 12px 0;"></div>
          </div>
        </section>
      </div>
    </ion-content>
  `,
})
export class EarningsPage {
  private readonly api = inject(KhaltyApiService);

  protected readonly period = signal<'today' | 'week' | 'month'>('today');
  protected readonly snapshot = signal<EarningsSnapshot | null>(null);
  protected readonly periods: Array<'today' | 'week' | 'month'> = ['today', 'week', 'month'];
  protected readonly placeholderImage = '/assets/3Y8D02V6PFNGCJDAT8JQ11F531.avif';

  constructor() {
    void this.load();
  }

  protected formatCurrency = formatCurrency;

  protected periodLabel(period: 'today' | 'week' | 'month'): string {
    return period === 'today' ? 'Today' : period === 'week' ? 'Week' : 'Month';
  }

  protected setPeriod(period: 'today' | 'week' | 'month'): void {
    this.period.set(period);
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      this.snapshot.set(await this.api.getEarnings(this.period()));
    } catch {
      this.snapshot.set(null);
    }
  }
}
