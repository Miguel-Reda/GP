import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { OrderSummary } from '../../core/models';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { formatCurrency, formatDateTime, statusToneLabel } from '../../core/utils';
import { PageHeaderComponent } from '../../shared/page-header.component';

@Component({
  standalone: true,
  imports: [CommonModule, IonicModule, PageHeaderComponent],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell">
        <app-page-header title="Orders" subtitle="Track every order"></app-page-header>

        <section class="hero-banner" style="padding: 18px; margin-bottom: 18px;">
          <div class="muted" style="color: rgba(255,255,255,0.86); margin-bottom: 8px;">Order overview</div>
          <div class="section-title section-title--xl" style="color: white; max-width: 260px; margin-bottom: 12px;">Keep tonight in motion.</div>
          <div class="chip-row">
            <span class="pill--ghost">{{ preparingCount() }} preparing</span>
            <span class="pill--ghost">{{ onTheWayCount() }} on the way</span>
          </div>
        </section>

        <h2 class="section-title" style="margin-bottom: 16px;">Orders History</h2>

        <div style="display: flex; flex-direction: column; gap: 14px;">
          <article
            *ngFor="let order of orders()"
            class="list-card"
            (click)="openOrder(order.id)"
            style="cursor: pointer; justify-content: space-between;"
          >
            <div style="min-width: 0;">
              <div style="color: var(--khalty-title); font-size: 18px; font-weight: 800;">{{ order.kitchenName }}</div>
              <div class="muted" style="font-size: 15px; margin-top: 12px;">{{ formatDateTime(order.placedAt || order.deliveryDate) }}</div>
            </div>
            <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 12px;">
              <span
                class="pill"
                [style.color]="pillColor(order.status)"
                [style.background]="pillBackground(order.status)"
                style="font-size: 13px; min-height: 30px;"
              >
                {{ statusToneLabel(order.status) }}
              </span>
              <div class="price">{{ formatCurrency(order.finalTotalAmount, order.currency) }}</div>
            </div>
          </article>
        </div>
      </div>
    </ion-content>
  `,
})
export class OrdersPage {
  private readonly api = inject(KhaltyApiService);
  private readonly router = inject(Router);

  readonly orders = signal<OrderSummary[]>([]);
  readonly formatCurrency = formatCurrency;
  readonly formatDateTime = formatDateTime;
  readonly statusToneLabel = statusToneLabel;

  readonly preparingCount = computed(
    () => this.orders().filter((order) => ['confirmed', 'preparing'].includes(order.status)).length
  );
  readonly onTheWayCount = computed(
    () => this.orders().filter((order) => order.status === 'out_for_delivery').length
  );

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    this.orders.set(await this.api.listOrders());
  }

  openOrder(orderId: string): void {
    void this.router.navigate(['/orders', orderId]);
  }

  pillColor(status: string): string {
    if (status === 'delivered') return '#4f8f63';
    if (status === 'out_for_delivery') return '#846600';
    return '#9a2130';
  }

  pillBackground(status: string): string {
    if (status === 'delivered') return 'rgba(111, 186, 129, 0.14)';
    if (status === 'out_for_delivery') return 'rgba(247, 214, 98, 0.22)';
    return 'rgba(201, 86, 96, 0.12)';
  }
}
