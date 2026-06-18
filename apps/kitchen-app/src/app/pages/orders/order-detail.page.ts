import { CommonModule } from '@angular/common';
import { Component, DestroyRef, ElementRef, ViewChild, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { OrderProgressComponent, type OrderProgressItem, formatOrderProgressMeta, getOrderProgressState } from '@khalty/ui/order-progress.component';
import { buildAddressMapPinHtml } from '../../core/address-location';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { OrderDetail } from '../../core/models';
import {
  buildStatusTimeline,
  chefStatusStepLabel,
  formatCurrency,
  formatDistance,
  formatPaymentMethod,
} from '../../core/utils';
import { PageHeaderComponent } from '../../shared/page-header.component';
import { PageSectionComponent } from '../../shared/page-section.component';

@Component({
  standalone: true,
  imports: [CommonModule, IonicModule, PageHeaderComponent, PageSectionComponent, OrderProgressComponent],
  styles: [`
    .delivery-map {
      height: 176px;
      border-radius: 24px;
      overflow: hidden;
      position: relative;
      background: linear-gradient(180deg, rgba(255, 244, 240, 0.9), rgba(248, 228, 221, 0.95));
    }

    .delivery-map-shell {
      position: relative;
      z-index: 0;
    }
  `],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell consumer-shell--tight" style="padding-bottom: 132px;">
        <app-page-header title="Order details" [subtitle]="'Order #' + orderShortId()" backLink="/orders"></app-page-header>

        <div *ngIf="order() as current">
          <section class="hero-banner" style="margin-bottom: 18px;">
            <div class="hero-banner__inner" style="display: block; position: relative;">
              <div style="font-size: 18px; font-weight: 800; color: rgba(255,255,255,0.92); margin-bottom: 8px;">{{ heroStatusLabel(current.status) }}</div>
              <div class="section-title section-title--xl" style="color: white; margin-bottom: 14px;">{{ current.consumerName }}</div>
              <div style="display: flex; gap: 10px;">
                <span class="pill--ghost">{{ formatPaymentMethod(current.paymentMethod) }}</span>
                <span class="pill--ghost">{{ formatDistance(current.deliveryDistanceKm ?? undefined) }}</span>
              </div>
              <div style="position: absolute; right: 6px; top: 2px; width: 84px; height: 84px; border-radius: 42px; background: rgba(255,255,255,0.12);"></div>
            </div>
          </section>

          <app-page-section title="Order progress" style="margin-bottom: 18px;">
            <app-order-progress [items]="orderProgressItems()"></app-order-progress>
          </app-page-section>

          <app-page-section title="Items in this order" style="margin-bottom: 18px;">
            <div *ngFor="let item of current.items; let last = last">
              <div class="meta-row" style="align-items: center;">
                <div style="display: flex; align-items: center; gap: 12px; min-width: 0; flex: 1;">
                  <img [src]="item.imageUrl || fallbackImage" alt="" class="thumb-image--small" />
                  <div>
                    <div style="font-size: 16px; font-weight: 900; color: var(--khalty-title);">{{ item.name }}</div>
                    <div *ngIf="item.note" class="muted" style="font-size: 13px; margin-top: 3px;">{{ item.note }}</div>
                    <div class="muted" style="font-size: 14px;">Qty {{ item.quantity }}</div>
                  </div>
                </div>
                <div style="font-size: 18px; font-weight: 900; color: var(--khalty-title);">{{ formatCurrency(item.totalAmount) }}</div>
              </div>
              <div *ngIf="!last" class="divider" style="margin: 12px 0;"></div>
            </div>
          </app-page-section>

          <app-page-section title="Delivery address" style="margin-bottom: 18px;">
            <div class="muted" style="font-size: 14px; margin-bottom: 12px;">{{ current.deliveryAddressLine1 }}</div>
            <div *ngIf="current.deliveryAddress?.deliveryNotes" class="muted" style="font-size: 14px; margin-bottom: 12px;">{{ current.deliveryAddress?.deliveryNotes }}</div>
            <div class="delivery-map-shell">
              <div #mapHost class="delivery-map"></div>
              <div style="position: absolute; left: 14px; top: 14px; padding: 8px 12px; border-radius: 999px; background: rgba(255,255,255,0.92); box-shadow: 0 10px 20px rgba(100,15,23,0.12); font-size: 14px; font-weight: 700; color: var(--khalty-title);">
                {{ formatDistance(current.deliveryDistanceKm ?? undefined) }} away
              </div>
              <button type="button" (click)="openInMaps(current)" style="position: absolute; inset: 0; border: 0; background: transparent;"></button>
            </div>
          </app-page-section>

          <app-page-section title="Payment" style="margin-bottom: 18px;">
            <div style="font-size: 15px; color: rgba(104,75,75,0.96);">{{ formatPaymentMethod(current.paymentMethod) }}</div>
          </app-page-section>

          <app-page-section title="Total breakdown">
            <div class="meta-row" style="margin-bottom: 8px;"><span class="muted">Subtotal</span><span class="muted">{{ formatCurrency(current.subtotalAmount) }}</span></div>
            <div class="meta-row" style="margin-bottom: 8px;"><span class="muted">Delivery fee</span><span class="muted">{{ formatCurrency(current.deliveryFeeAmount) }}</span></div>
            <div class="meta-row" style="margin-bottom: 14px;"><span style="font-size: 18px; font-weight: 900; color: var(--khalty-title);">Total</span><strong style="font-size: 18px; color: var(--khalty-title);">{{ formatCurrency(current.finalTotalAmount) }}</strong></div>
          </app-page-section>
        </div>

        <div *ngIf="errorMessage()" class="message-banner message-banner--error" style="margin-top: 16px;">
          {{ errorMessage() }}
        </div>

        <div class="sticky-cta" *ngIf="order() as current">
          <div class="grid-two">
            <a [href]="'tel:' + (current.consumerPhoneNumber || '+201001234567')" class="secondary-button" style="text-align: center;" (click)="$event.stopPropagation()">Call {{ current.consumerName.split(' ')[0] }}</a>
            <button type="button" class="primary-button" [disabled]="!canAdvance(current.status)" (click)="advance(current)">
              {{ bottomActionLabel(current.status) }}
            </button>
          </div>
        </div>
      </div>
    </ion-content>
  `,
})
export class OrderDetailPage {
  protected readonly route = inject(ActivatedRoute);
  private readonly api = inject(KhaltyApiService);
  private readonly destroyRef = inject(DestroyRef);

  private mapHost?: ElementRef<HTMLDivElement>;
  private mapInitQueued = false;

  @ViewChild('mapHost')
  private set mapHostRef(element: ElementRef<HTMLDivElement> | undefined) {
    this.mapHost = element;
    if (element) {
      this.queueMapInitialization();
    }
  }

  private map?: import('leaflet').Map;
  private marker?: import('leaflet').Marker;
  private mapInitializing = false;
  private destroyed = false;

  protected readonly order = signal<OrderDetail | null>(null);
  protected readonly errorMessage = signal('');
  protected readonly fallbackImage = '/assets/3Y8D02V6PFNGCJDAT8JQ11F531.avif';

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.destroyed = true;
      this.map?.remove();
      this.map = undefined;
      this.marker = undefined;
      this.mapHost = undefined;
    });
  }

  ionViewWillEnter(): void {
    void this.load();
  }

  protected formatCurrency = formatCurrency;
  protected formatDistance = formatDistance;
  protected formatPaymentMethod = formatPaymentMethod;

  protected orderShortId(): string {
    const orderId = this.order()?.id || this.route.snapshot.paramMap.get('orderId') || '';
    return orderId ? orderId.slice(0, 4).toUpperCase() : '2411';
  }

  protected heroStatusLabel(status: string): string {
    return chefStatusStepLabel(status);
  }

  protected timeline() {
    const current = this.order();
    return current ? buildStatusTimeline(current) : [];
  }

  protected orderProgressItems(): OrderProgressItem[] {
    const currentStatus = this.order()?.status;

    return this.timeline().map((event) => {
      const state = getOrderProgressState(event.status, currentStatus);

      return {
        id: event.id,
        status: event.status,
        title: chefStatusStepLabel(event.status),
        detail: event.note || undefined,
        meta: formatOrderProgressMeta(event.occurredAt, state),
        state,
      };
    });
  }

  protected bottomActionLabel(status: string): string {
    const map: Record<string, string> = {
      pending: 'Preparing',
      confirmed: 'Ready to deliver',
      preparing: 'On the way',
      out_for_delivery: 'Mark delivered',
      delivered: 'Delivered',
    };

    return map[status] || 'Update';
  }

  protected canAdvance(status: string): boolean {
    return ['pending', 'confirmed', 'preparing', 'out_for_delivery'].includes(status);
  }

  protected async advance(order: OrderDetail): Promise<void> {
    const nextStatus: Record<string, string> = {
      pending: 'confirmed',
      confirmed: 'preparing',
      preparing: 'out_for_delivery',
      out_for_delivery: 'delivered',
    };

    const next = nextStatus[order.status];
    if (!next) {
      return;
    }

    await this.api.updateOrderStatus(order.id, next);
    await this.load();
  }

  protected openInMaps(order: OrderDetail): void {
    if (typeof window === 'undefined') {
      return;
    }

    const href = this.mapsHref(order);
    window.open(href, '_blank', 'noopener,noreferrer');
  }

  private mapsHref(order: OrderDetail): string {
    const coordinates = order.deliveryAddress?.coordinates;
    if (coordinates) {
      return `https://www.google.com/maps/search/?api=1&query=${coordinates.latitude},${coordinates.longitude}`;
    }

    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.deliveryAddressLine1)}`;
  }

  private async initializeMap(): Promise<void> {
    const host = this.mapHost?.nativeElement;
    if (this.destroyed || this.map || this.mapInitializing || !host) {
      return;
    }

    const current = this.order();
    const coordinates = current?.deliveryAddress?.coordinates;
    if (!coordinates) {
      return;
    }

    this.mapInitializing = true;
    try {
      const L = await import('leaflet');
      if (this.destroyed || this.map || this.mapHost?.nativeElement !== host) {
        return;
      }

      const markerIcon = L.divIcon({
        className: '',
        html: buildAddressMapPinHtml(),
        iconSize: [36, 48],
        iconAnchor: [18, 48],
      });

      this.map = L.map(host, {
        zoomControl: false,
        attributionControl: false,
        dragging: false,
        scrollWheelZoom: false,
        doubleClickZoom: false,
        touchZoom: false,
        boxZoom: false,
        keyboard: false,
      }).setView([coordinates.latitude, coordinates.longitude], 15);

      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(this.map);

      this.marker = L.marker([coordinates.latitude, coordinates.longitude], {
        icon: markerIcon,
      }).addTo(this.map);

      queueMicrotask(() => this.map?.invalidateSize());
    } finally {
      this.mapInitializing = false;
    }
  }

  private syncMap(): void {
    const coordinates = this.order()?.deliveryAddress?.coordinates;
    if (!coordinates || !this.map || !this.marker) {
      return;
    }

    this.marker.setLatLng([coordinates.latitude, coordinates.longitude]);
    this.map.setView([coordinates.latitude, coordinates.longitude], this.map.getZoom(), { animate: false });
  }

  private async load(): Promise<void> {
    const orderId = this.route.snapshot.paramMap.get('orderId');
    if (!orderId) {
      return;
    }

    try {
      this.errorMessage.set('');
      this.order.set(await this.api.getOrderDetail(orderId));
      if (this.map) {
        this.syncMap();
      } else {
        this.queueMapInitialization();
      }
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Unable to load this order.');
    }
  }

  private queueMapInitialization(): void {
    if (this.destroyed || this.map || this.mapInitializing || this.mapInitQueued) {
      return;
    }

    this.mapInitQueued = true;
    queueMicrotask(() => {
      this.mapInitQueued = false;
      void this.initializeMap();
    });
  }
}
