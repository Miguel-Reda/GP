import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { OrderProgressComponent, type OrderProgressItem, formatOrderProgressMeta, getOrderProgressState } from '@khalty/ui/order-progress.component';
import { DESIGN_ASSETS } from '../../core/design';
import { OrderDetail, OrderStatusEvent } from '../../core/models';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { buildStatusTimeline, formatCurrency, formatDateTime, formatPhoneNumber, statusLabel, statusToneLabel } from '../../core/utils';
import { PageHeaderComponent } from '../../shared/page-header.component';
import { PageSectionComponent } from '../../shared/page-section.component';

@Component({
  standalone: true,
  imports: [CommonModule, IonicModule, PageHeaderComponent, PageSectionComponent, OrderProgressComponent],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell consumer-shell--tight" style="padding-bottom: 118px;">
        <app-page-header title="Order details" [subtitle]="orderSubtitle()" backLink="/orders"></app-page-header>


        <div *ngIf="order() as currentOrder">
          <section class="hero-banner" style="padding: 18px; margin-bottom: 18px; position: relative;">
            <div style="font-size: 14px; font-weight: 800; color: rgba(255,255,255,0.92); margin-bottom: 10px;">{{ statusToneLabel(currentOrder.status) }}</div>
            <div class="section-title section-title--xl" style="color: white; margin-bottom: 14px;">{{ currentOrder.kitchenName || 'Nana\\'s Oven' }}</div>
            <div class="chip-row">
              <span class="pill--ghost">Cash on delivery</span>
              <span class="pill--ghost">{{ formatDateTime(currentOrder.placedAt) }}</span>
            </div>
            <div style="position: absolute; right: 18px; top: 18px; width: 82px; height: 82px; border-radius: 41px; background: rgba(255,255,255,0.12);"></div>
          </section>

          <app-page-section title="Order progress" style="margin-bottom: 18px;">
            <app-order-progress [items]="orderProgressItems()"></app-order-progress>
          </app-page-section>

          <app-page-section title="Items in this order" style="margin-bottom: 18px;">
            <div style="display: flex; flex-direction: column; gap: 14px;">
              <div *ngFor="let item of currentOrder.items; let isLast = last">
                <div class="meta-row">
                  <div style="display: flex; align-items: center; gap: 10px; flex: 1 1 auto; min-width: 0;">
                    <img class="thumb-image thumb-image--small" [src]="item.imageUrl || fallbackImage" [alt]="item.itemName" />
                    <div>
                      <div style="color: var(--khalty-title); font-size: 18px; font-weight: 800;">{{ item.itemName }}</div>
                      <div *ngIf="item.note" class="muted" style="font-size: 13px; margin-top: 3px;">{{ item.note }}</div>
                      <div style="color: #c65848; font-size: 12px; margin-top: 2px;">Qty {{ item.quantity }}</div>
                    </div>
                  </div>
                  <div class="price">{{ formatCurrency(item.lineTotalAmount, currentOrder.currency) }}</div>
                </div>
                <div *ngIf="!isLast" class="divider" style="margin-top: 14px;"></div>
              </div>
            </div>
          </app-page-section>

          <app-page-section title="Delivery address" style="margin-bottom: 18px;">
            <div style="color: var(--khalty-title); font-size: 18px; font-weight: 800;">{{ currentOrder.deliveryAddress?.label || 'Home' }}</div>
            <div class="section-copy">{{ currentOrder.deliveryAddress?.addressLine1 }}, {{ currentOrder.deliveryAddress?.city }}, {{ currentOrder.deliveryAddress?.governorate }}</div>
          </app-page-section>

          <app-page-section title="Payment" style="margin-bottom: 18px;">
            <div class="section-copy">Cash on delivery</div>
          </app-page-section>

          <app-page-section title="Total breakdown" style="margin-bottom: 0;">
            <div class="meta-row"><span class="muted">Subtotal</span><span class="muted">{{ formatCurrency(currentOrder.subtotalAmount, currentOrder.currency) }}</span></div>
            <div class="meta-row" style="margin-top: 12px;"><span class="muted">Delivery fee</span><span class="muted">{{ formatCurrency(currentOrder.deliveryFeeAmount, currentOrder.currency) }}</span></div>
            <div class="meta-row" style="margin-top: 12px;"><span class="muted">Platform fee</span><span class="muted">{{ formatCurrency(currentOrder.platformFeeAmount, currentOrder.currency) }}</span></div>
            <div class="divider" style="margin: 14px 0;"></div>
            <div class="meta-row"><span class="section-title" style="font-size: 18px;">Total</span><span class="section-title" style="font-size: 18px;">{{ formatCurrency(currentOrder.finalTotalAmount, currentOrder.currency) }}</span></div>
          </app-page-section>
        </div>

        <div *ngIf="errorMessage()" class="message-banner message-banner--error" style="margin-bottom: 16px;">
          {{ errorMessage() }}
        </div>

        <div class="sticky-cta" *ngIf="order() as currentOrder">
          <button
            class="primary-button"
            type="button"
            (click)="bottomAction(currentOrder)"
            [style.flex]="currentOrder.status === 'delivered' ? '1 1 auto' : null"
            style="justify-content: space-between; padding: 0 18px;"
          >
            <span>{{ currentOrder.status === 'delivered' ? 'Reorder' : 'Need Help?' }}</span>
            <span
              *ngIf="currentOrder.status === 'delivered'"
              style="display: flex; flex-direction: column; align-items: flex-end; line-height: 1.05;"
            >
              <span style="font-size: 11px; font-weight: 600; color: rgba(255,248,243,0.74);">Subtotal</span>
              <span>{{ formatCurrency(currentOrder.subtotalAmount, currentOrder.currency) }}</span>
            </span>
            <span
              *ngIf="currentOrder.status !== 'delivered' && currentOrder.chefPhoneNumber"
              style="display: flex; flex-direction: column; align-items: flex-end; line-height: 1.05;"
            >
              <span style="font-size: 11px; font-weight: 600; color: rgba(255,248,243,0.74);">Call Chef</span>
              <span>{{ formatPhoneNumber(currentOrder.chefPhoneNumber) }}</span>
            </span>
          </button>
          <button
            *ngIf="currentOrder.status === 'delivered'"
            class="icon-button"
            type="button"
            [attr.aria-label]="currentOrder.hasReview ? 'Order already reviewed' : 'Review order'"
            (click)="openReview(currentOrder)"
            style="width: 68px; height: 68px; border-radius: 34px; background: #fff5f0; color: #eab23f; box-shadow: 0 18px 32px rgba(100, 15, 23, 0.16); flex: 0 0 68px; font-size: 32px;"
          >
            <ion-icon [name]="currentOrder.hasReview ? 'star' : 'star-outline'"></ion-icon>
          </button>
        </div>
      </div>
    </ion-content>
  `,
})
export class OrderDetailPage {
  private readonly api = inject(KhaltyApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly order = signal<OrderDetail | null>(null);
  readonly timeline = signal<OrderStatusEvent[]>([]);
  readonly errorMessage = signal('');
  readonly orderProgressItems = computed<OrderProgressItem[]>(() => {
    const currentStatus = this.order()?.status;

    return this.timeline().map((event) => {
      const state = getOrderProgressState(event.status, currentStatus);

      return {
        id: event.id,
        status: event.status,
        title: statusLabel(event.status),
        detail: event.note || undefined,
        meta: formatOrderProgressMeta(event.occurredAt, state),
        state,
      };
    });
  });
  readonly formatCurrency = formatCurrency;
  readonly formatDateTime = formatDateTime;
  readonly formatPhoneNumber = formatPhoneNumber;
  readonly statusToneLabel = statusToneLabel;
  readonly fallbackImage = DESIGN_ASSETS.plateHero;

  ionViewWillEnter(): void {
    void this.load();
  }

  orderSubtitle(): string {
    const orderId = this.order()?.id;
    return `Order #${orderId ? orderId.slice(0, 4).toUpperCase() : '0000'}`;
  }

  async load(): Promise<void> {
    this.errorMessage.set('');

    try {
      const orderId = this.route.snapshot.paramMap.get('orderId') || '';
      const order = await this.api.getOrder(orderId);
      this.order.set(order);
      this.timeline.set(buildStatusTimeline(order));
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Unable to load this order.');
    }
  }

  bottomAction(order: OrderDetail): void {
    if (order.status === 'delivered') {
      void this.router.navigate(['/kitchens', order.kitchenId]);
      return;
    }

    window.location.href = `tel:${order.chefPhoneNumber || '+201000000000'}`;
  }

  openReview(order: OrderDetail): void {
    if (order.hasReview) {
      return;
    }

    void this.router.navigate(['/orders', order.id, 'review']);
  }
}
