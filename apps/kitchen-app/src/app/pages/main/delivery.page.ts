import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { ChefOrdersListItem } from '../../core/models';
import { formatDistance } from '../../core/utils';

@Component({
  standalone: true,
  imports: [CommonModule, IonicModule],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell" style="padding-bottom: 118px;">
        <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 18px;">
          <img src="/assets/3GPPVEPD293AZGGKDE4E663CQQ.png" alt="Khalty" style="width: 38px; height: 38px; border-radius: 19px; box-shadow: 0 10px 24px rgba(100, 15, 23, 0.14);" />
          <div>
            <div style="font-size: 18px; font-weight: 900; color: var(--khalty-title);">Delivery</div>
            <div class="muted" style="font-size: 12px;">Orders that are ready to go</div>
          </div>
        </div>

        <section class="hero-banner" style="margin-bottom: 14px;">
          <div class="hero-banner__inner" style="display: block;">
            <div class="meta-row" style="align-items: flex-start; margin-bottom: 10px;">
              <div style="font-size: 12px; font-weight: 800; color: rgba(255,255,255,0.84);">NEXT STOP</div>
              <div style="width: 44px; height: 44px; border-radius: 22px; background: rgba(255,255,255,0.12); display: inline-flex; align-items: center; justify-content: center;">
                <ion-icon name="location-outline" style="font-size: 18px; color: white;"></ion-icon>
              </div>
            </div>
            <div style="font-size: 24px; line-height: 1.08; font-weight: 900; color: white; margin-bottom: 16px;">
              {{ nextStopName() }}, {{ formatDistance(nextStopDistance()) }} away.
            </div>
            <div class="grid-two" style="gap: 12px;">
              <div style="padding: 14px; border-radius: 20px; background: rgba(255,255,255,0.12); color: white;">
                <div style="font-size: 12px; font-weight: 800; color: rgba(255,255,255,0.84);">READY TO DELIVER</div>
                <div style="font-size: 18px; font-weight: 900;">{{ readyOrders().length }} orders</div>
              </div>
              <div style="padding: 14px; border-radius: 20px; background: rgba(255,255,255,0.12); color: white;">
                <div style="font-size: 12px; font-weight: 800; color: rgba(255,255,255,0.84);">DELIVERED</div>
                <div style="font-size: 18px; font-weight: 900;">{{ deliveredOrders().length }} order</div>
              </div>
            </div>
          </div>
        </section>

        <div style="display: flex; flex-direction: column; gap: 14px;">
          <article
            *ngFor="let order of orderedDeliveries()"
            class="surface-card"
            style="display: block; padding: 16px; cursor: pointer;"
            (click)="openDetail(order.id)"
          >
            <div class="meta-row" style="align-items: flex-start; margin-bottom: 10px;">
              <div style="min-width: 0; flex: 1;">
                <div style="font-size: 18px; font-weight: 900; color: var(--khalty-title); margin-bottom: 6px;">{{ order.consumerName }}</div>
                <div class="muted" style="font-size: 14px; line-height: 1.3;">{{ order.deliveryAddressLine1 }} · {{ formatDistance(order.deliveryDistanceKm ?? undefined) }}</div>
              </div>
              <div
                style="display: inline-flex; min-height: 28px; align-items: center; padding: 0 10px; border-radius: 999px; font-size: 11px; font-weight: 800;"
                [style.background]="badgeBackground(order.status)"
                [style.color]="badgeColor(order.status)"
              >
                {{ badgeLabel(order.status) }}
              </div>
            </div>
            <div class="grid-two" style="gap: 10px;">
              <a class="ghost-button" style="min-height: 36px; border-radius: 18px; font-size: 14px; font-weight: 700; background: rgba(127,15,31,0.05);" [attr.href]="'tel:' + supportPhone" (click)="$event.stopPropagation()">Call</a>
              <a
                [ngClass]="order.status === 'delivered' ? 'ghost-button' : 'primary-button'"
                style="min-height: 36px; border-radius: 18px; font-size: 14px; font-weight: 700; box-shadow: none;"
                [href]="mapsHref(order)"
                target="_blank"
                rel="noreferrer"
                (click)="$event.stopPropagation()"
              >
                Open in Maps
              </a>
            </div>
          </article>
        </div>
      </div>
    </ion-content>
  `,
})
export class DeliveryPage {
  private readonly api = inject(KhaltyApiService);
  private readonly router = inject(Router);

  protected readonly orders = signal<ChefOrdersListItem[]>([]);
  protected readonly nextStop = signal<{ name?: string | null; distanceKm?: number | null }>({});
  protected readonly supportPhone = '+201001234567';

  ionViewWillEnter(): void {
    void this.load();
  }

  protected formatDistance = formatDistance;

  protected readyOrders(): ChefOrdersListItem[] {
    return this.orders().filter((order) => ['confirmed', 'preparing'].includes(order.status));
  }

  protected deliveredOrders(): ChefOrdersListItem[] {
    return this.orders().filter((order) => order.status === 'delivered');
  }

  protected orderedDeliveries(): ChefOrdersListItem[] {
    return this.orders();
  }

  protected nextStopName(): string {
    return this.nextStop().name || this.readyOrders()[0]?.consumerName || 'Noura';
  }

  protected nextStopDistance(): number {
    return this.nextStop().distanceKm || this.readyOrders()[0]?.deliveryDistanceKm || 1.9;
  }

  protected badgeLabel(status: string): string {
    const map: Record<string, string> = {
      preparing: 'READY TO DELIVER',
      confirmed: 'READY TO DELIVER',
      out_for_delivery: 'ON THE WAY',
      delivered: 'DELIVERED',
    };
    return map[status] || 'READY TO DELIVER';
  }

  protected badgeBackground(status: string): string {
    return status === 'delivered' ? '#eff2ef' : '#eef8f2';
  }

  protected badgeColor(status: string): string {
    return status === 'delivered' ? '#8d9690' : '#6e8f77';
  }

  protected mapsHref(order: ChefOrdersListItem): string {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.deliveryAddressLine1)}`;
  }

  protected openDetail(orderId: string): void {
    void this.router.navigate(['/orders', orderId]);
  }

  private async load(): Promise<void> {
    try {
      const response = await this.api.getDeliveryBoard();
      this.orders.set(response.orders || []);
      this.nextStop.set({
        name: response.nextStopName,
        distanceKm: response.nextStopDistanceKm,
      });
    } catch {
      this.orders.set([]);
      this.nextStop.set({});
    }
  }
}
