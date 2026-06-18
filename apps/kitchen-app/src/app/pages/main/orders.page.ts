import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { ChefOrdersListItem } from '../../core/models';
import { formatCompactDate, formatDistance, statusLabel } from '../../core/utils';

@Component({
  standalone: true,
  imports: [CommonModule, IonicModule],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell" style="padding-bottom: 118px;">
        <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 18px;">
          <img src="/assets/3GPPVEPD293AZGGKDE4E663CQQ.png" alt="Khalty" style="width: 38px; height: 38px; border-radius: 19px; box-shadow: 0 10px 24px rgba(100, 15, 23, 0.14);" />
          <div>
            <div style="font-size: 18px; font-weight: 900; color: var(--khalty-title);">Orders</div>
            <div class="muted" style="font-size: 12px;">Review the day and start cooking</div>
          </div>
        </div>

        <div class="grid-two" style="grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-bottom: 12px;">
          <button type="button" class="pill" [class.is-active]="isTodaySelected()" (click)="selectToday()">Today</button>
          <button type="button" class="pill" [class.is-active]="isTomorrowSelected()" (click)="selectTomorrow()">Tomorrow</button>
          <button type="button" class="pill" [class.is-active]="isPickDaySelected()" (click)="openPickDayPicker()">{{ pickDayLabel() }}</button>
        </div>

        <div class="grid-two" style="margin-bottom: 16px;">
          <button type="button" class="pill" [class.is-active]="selectedView() === 'orders'" (click)="selectedView.set('orders')">Orders</button>
          <button type="button" class="pill" [class.is-active]="selectedView() === 'dishes'" (click)="selectedView.set('dishes')">Dishes</button>
        </div>

        <div *ngIf="loading()" style="display: flex; justify-content: center; padding-top: 48px;">
          <ion-spinner name="crescent"></ion-spinner>
        </div>

        <section *ngIf="selectedView() === 'dishes' && groupedDishes().length > 0" class="hero-banner" style="margin-bottom: 14px;">
          <div class="hero-banner__inner" style="display: block;">
            <div class="meta-row" style="align-items: flex-start; margin-bottom: 14px;">
              <div style="font-size: 12px; font-weight: 800; color: rgba(255,255,255,0.88);">SHOPPING SUMMARY</div>
              <div style="font-size: 14px; font-weight: 800; color: rgba(255,255,255,0.92);">{{ selectedDateLabel() }}</div>
            </div>
            <div style="font-size: 22px; line-height: 1.06; font-weight: 900; color: white; margin-bottom: 16px;">
              Buy for {{ visibleOrders().length }} orders across {{ groupedDishes().length }} dishes.
            </div>
            <div class="grid-two" style="gap: 12px;">
              <div style="padding: 14px; border-radius: 20px; background: rgba(255,255,255,0.12);">
                <div style="font-size: 12px; font-weight: 800; color: rgba(255,255,255,0.78); margin-bottom: 4px;">TOTAL PORTIONS</div>
                <div style="font-size: 18px; font-weight: 900; color: white;">{{ totalPortions() }}</div>
              </div>
              <div style="padding: 14px; border-radius: 20px; background: rgba(255,255,255,0.12);">
                <div style="font-size: 12px; font-weight: 800; color: rgba(255,255,255,0.78); margin-bottom: 4px;">TOP DISH</div>
                <div style="font-size: 18px; font-weight: 900; color: white;">{{ topDishName() }}</div>
              </div>
            </div>
          </div>
        </section>

        <div *ngIf="selectedView() === 'orders'" style="display: flex; flex-direction: column; gap: 14px;">
          <article
            *ngFor="let order of visibleOrders()"
            class="surface-card"
            style="display: block; padding: 16px; cursor: pointer;"
            (click)="openDetail(order.id)"
          >
            <div class="meta-row" style="align-items: flex-start; margin-bottom: 12px;">
              <div style="min-width: 0; flex: 1;">
                <div style="font-size: 18px; line-height: 1.08; font-weight: 900; color: var(--khalty-title); margin-bottom: 8px;">{{ order.consumerName }}</div>
                <div style="font-size: 15px; line-height: 1.25; color: rgba(104, 75, 75, 0.96);">{{ summaryLine(order, 0) }}</div>
                <div *ngIf="summaryLine(order, 1)" style="font-size: 15px; line-height: 1.25; color: rgba(104, 75, 75, 0.96); margin-top: 2px;">{{ summaryLine(order, 1) }}</div>
              </div>
              <div style="text-align: right; flex: 0 0 auto;">
                <div style="font-size: 14px; font-weight: 800; color: var(--khalty-title); margin-bottom: 8px;">{{ formatDistance(order.deliveryDistanceKm ?? undefined) }}</div>
                <div
                  style="display: inline-flex; min-height: 28px; align-items: center; padding: 0 10px; border-radius: 999px; font-size: 11px; font-weight: 800;"
                  [style.background]="statusBadgeBackground(order.status)"
                  [style.color]="statusBadgeColor(order.status)"
                >
                  {{ statusBadgeLabel(order.status) }}
                </div>
              </div>
            </div>

            <div class="grid-two" style="gap: 10px;">
              <button
                type="button"
                class="ghost-button"
                style="min-height: 36px; border-radius: 18px; font-size: 14px; font-weight: 700; background: rgba(127,15,31,0.05);"
                (click)="secondaryAction(order, $event)"
              >
                {{ secondaryActionLabel(order.status) }}
              </button>
              <button
                type="button"
                class="primary-button"
                style="min-height: 36px; border-radius: 18px; font-size: 14px; font-weight: 700; box-shadow: none;"
                (click)="advance(order, $event)"
              >
                {{ primaryActionLabel(order.status) }}
              </button>
            </div>
          </article>
          <section *ngIf="visibleOrders().length === 0" class="surface-card" style="display: block; padding: 18px;">
            <div style="font-size: 18px; font-weight: 900; color: var(--khalty-title); margin-bottom: 6px;">No orders for {{ selectedDayReference() }}</div>
            <div class="muted" style="font-size: 14px;">Use the day filter above to review another service day.</div>
          </section>
        </div>

        <div *ngIf="selectedView() === 'dishes'" style="display: flex; flex-direction: column; gap: 12px;">
          <article *ngFor="let dish of groupedDishes()" class="surface-card" style="display: block; padding: 14px 16px;">
            <div class="meta-row" style="align-items: center;">
              <div style="display: flex; align-items: center; gap: 12px; min-width: 0; flex: 1;">
                <img [src]="dish.imageUrl || fallbackImage" alt="" class="thumb-image--small" style="width: 50px; height: 50px; border-radius: 16px;" />
                <div style="min-width: 0;">
                  <div style="font-size: 18px; line-height: 1.08; font-weight: 900; color: var(--khalty-title);">{{ dish.name }}</div>
                  <div class="muted" style="font-size: 14px; margin-top: 4px;">{{ dish.portions }} portions · {{ dish.orders }} orders</div>
                </div>
              </div>
              <div *ngIf="dish.buyNote" style="display: inline-flex; min-height: 28px; align-items: center; padding: 0 10px; border-radius: 999px; background: #f2fbf4; color: #5d8d69; font-size: 11px; font-weight: 800; max-width: 148px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                {{ dish.buyNote }}
              </div>
            </div>
          </article>
          <section *ngIf="groupedDishes().length === 0" class="surface-card" style="display: block; padding: 18px;">
            <div style="font-size: 18px; font-weight: 900; color: var(--khalty-title); margin-bottom: 6px;">No dishes for {{ selectedDayReference() }}</div>
            <div class="muted" style="font-size: 14px;">Switch the day filter to inspect production for another date.</div>
          </section>
        </div>
      </div>
    </ion-content>

    <ion-modal
      cssClass="khalty-sheet-modal"
      [isOpen]="pickDayOpen()"
      [breakpoints]="sheetBreakpoints"
      [initialBreakpoint]="1"
      [handle]="true"
      handleBehavior="cycle"
      [backdropDismiss]="true"
      (didDismiss)="closePickDayPicker()"
    >
      <ng-template>
        <div class="sheet-shell">
          <button type="button" class="icon-button" style="width: 36px; height: 36px; border-radius: 18px;" (click)="closePickDayPicker()">
            <ion-icon name="close-outline"></ion-icon>
          </button>
          <section class="surface-card" style="padding: 16px; margin-top: 10px;">
            <div style="font-size: 20px; font-weight: 900; color: var(--khalty-title); margin-bottom: 16px;">Pick day</div>
            <ion-datetime
              class="khalty-sheet-datetime"
              presentation="date"
              [value]="pickDayValue()"
              [min]="calendarDate(0)"
              [max]="calendarDate(30)"
              [preferWheel]="false"
              (ionChange)="onPickDayValueChange($event)"
            ></ion-datetime>
            <div class="grid-two" style="margin-top: 16px;">
              <button type="button" class="ghost-button" (click)="closePickDayPicker()">Cancel</button>
              <button type="button" class="primary-button" (click)="applyPickDay()">Apply</button>
            </div>
          </section>
        </div>
      </ng-template>
    </ion-modal>
  `,
})
export class OrdersPage {
  private readonly api = inject(KhaltyApiService);
  private readonly router = inject(Router);

  protected readonly sheetBreakpoints: [0, 1] = [0, 1];
  protected readonly loading = signal(true);
  protected readonly orders = signal<ChefOrdersListItem[]>([]);
  protected readonly selectedDate = signal(this.calendarDate(0));
  protected readonly selectedView = signal<'orders' | 'dishes'>('orders');
  protected readonly pickDayOpen = signal(false);
  protected readonly pickDayValue = signal('');
  protected readonly fallbackImage = '/assets/3Y8D02V6PFNGCJDAT8JQ11F531.avif';

  ionViewWillEnter(): void {
    void this.load();
  }

  protected formatDistance = formatDistance;

  protected visibleOrders(): ChefOrdersListItem[] {
    const activeDate = this.selectedDate() || this.calendarDate(0);
    return this.orders().filter((order) => order.deliveryDate === activeDate);
  }

  protected groupedDishes(): Array<{
    name: string;
    portions: number;
    orders: number;
    imageUrl?: string | null;
    buyNote: string;
  }> {
    const grouped = new Map<
      string,
      { name: string; portions: number; orders: number; imageUrl?: string | null; notes: Set<string> }
    >();

    for (const order of this.visibleOrders()) {
      for (const item of order.items || []) {
        const key = item.menuItemId || item.name;
        if (!grouped.has(key)) {
          grouped.set(key, {
            name: item.name,
            portions: 0,
            orders: 0,
            imageUrl: item.imageUrl || null,
            notes: new Set<string>(),
          });
        }

        const row = grouped.get(key)!;
        row.portions += item.quantity;
        row.orders += 1;
        if (item.note) {
          row.notes.add(item.note);
        }
      }
    }

    return Array.from(grouped.values())
      .sort((left, right) => right.portions - left.portions)
      .map((dish) => ({
        name: dish.name,
        portions: dish.portions,
        orders: dish.orders,
        imageUrl: dish.imageUrl,
        buyNote: this.buildBuyNote(dish.notes),
      }));
  }

  protected totalPortions(): number {
    return this.groupedDishes().reduce((sum, dish) => sum + dish.portions, 0);
  }

  protected topDishName(): string {
    return this.groupedDishes()[0]?.name || 'No dishes';
  }

  protected selectedDateLabel(): string {
    const value = this.selectedDate() || this.calendarDate(0);
    return formatCompactDate(value);
  }

  protected selectedDayReference(): string {
    if (this.isTodaySelected()) {
      return 'today';
    }

    if (this.isTomorrowSelected()) {
      return 'tomorrow';
    }

    return formatCompactDate(this.selectedDate());
  }

  protected pickDayLabel(): string {
    return this.isPickDaySelected() ? formatCompactDate(this.selectedDate()) : 'Pick Day';
  }

  protected isTodaySelected(): boolean {
    return (this.selectedDate() || this.calendarDate(0)) === this.calendarDate(0);
  }

  protected isTomorrowSelected(): boolean {
    return (this.selectedDate() || this.calendarDate(0)) === this.calendarDate(1);
  }

  protected isPickDaySelected(): boolean {
    const selected = this.selectedDate();
    return Boolean(selected && selected !== this.calendarDate(0) && selected !== this.calendarDate(1));
  }

  protected selectToday(): void {
    this.selectedDate.set(this.calendarDate(0));
  }

  protected selectTomorrow(): void {
    this.selectedDate.set(this.calendarDate(1));
  }

  protected openPickDayPicker(): void {
    this.pickDayValue.set(this.selectedDate() || this.calendarDate(0));
    this.pickDayOpen.set(true);
  }

  protected closePickDayPicker(): void {
    this.pickDayOpen.set(false);
  }

  protected onPickDayValueChange(event: CustomEvent<{ value?: string | string[] | null }>): void {
    this.pickDayValue.set(this.normalizePickerValue(event.detail.value, this.selectedDate() || this.calendarDate(0)));
  }

  protected applyPickDay(): void {
    const value = this.normalizeDateValue(this.pickDayValue(), this.selectedDate() || this.calendarDate(0));
    this.selectedDate.set(value);
    this.closePickDayPicker();
  }

  protected statusBadgeLabel(status: string): string {
    const map: Record<string, string> = {
      pending: 'PLACED',
      confirmed: 'PREPARING',
      preparing: 'READY TO DELIVER',
      out_for_delivery: 'ON THE WAY',
      delivered: 'DELIVERED',
    };
    return map[status] || statusLabel(status).toUpperCase();
  }

  protected statusBadgeBackground(status: string): string {
    const map: Record<string, string> = {
      pending: '#fff7de',
      confirmed: '#fff0ec',
      preparing: '#eef9f1',
      out_for_delivery: '#eef8f2',
      delivered: '#eff2ef',
    };
    return map[status] || '#fff4ef';
  }

  protected statusBadgeColor(status: string): string {
    const map: Record<string, string> = {
      pending: '#b18a2b',
      confirmed: '#cf7964',
      preparing: '#5d8d69',
      out_for_delivery: '#7b8d7f',
      delivered: '#8d9690',
    };
    return map[status] || '#9d6c63';
  }

  protected primaryActionLabel(status: string): string {
    const map: Record<string, string> = {
      pending: 'Preparing',
      confirmed: 'Ready to deliver',
      preparing: 'On the way',
      out_for_delivery: 'Delivered',
      delivered: 'Delivered',
    };
    return map[status] || statusLabel(status);
  }

  protected secondaryActionLabel(status: string): string {
    if (status === 'pending' || status === 'confirmed') {
      return 'Reject';
    }

    if (status === 'preparing' || status === 'out_for_delivery') {
      return 'Call';
    }

    return 'View';
  }

  protected summaryLine(order: ChefOrdersListItem, index: number): string {
    const items = order.items || [];
    const item = items[index];

    if (!item) {
      return order.itemsSummary[index] || '';
    }

    const base = `${item.quantity}x ${item.name}`;
    if (item.note) {
      return `${base} · ${item.note}`;
    }

    return base;
  }

  protected async advance(order: ChefOrdersListItem, event: Event): Promise<void> {
    event.stopPropagation();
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

  protected async secondaryAction(order: ChefOrdersListItem, event: Event): Promise<void> {
    event.stopPropagation();

    if (order.status === 'pending' || order.status === 'confirmed') {
      await this.api.updateOrderStatus(order.id, 'cancelled');
      await this.load();
      return;
    }

    if ((order.status === 'preparing' || order.status === 'out_for_delivery') && order.consumerPhoneNumber) {
      if (typeof window !== 'undefined') {
        window.location.href = `tel:${order.consumerPhoneNumber}`;
      }
      return;
    }

    this.openDetail(order.id);
  }

  protected openDetail(orderId: string): void {
    void this.router.navigate(['/orders', orderId]);
  }

  protected calendarDate(daysFromToday: number): string {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() + daysFromToday);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  private buildBuyNote(notes: Set<string>): string {
    const values = Array.from(notes).filter(Boolean);

    if (values.length === 1) {
      return values[0];
    }

    if (values.length > 1) {
      return `${values.length} noted requests`;
    }

    return '';
  }

  private async load(): Promise<void> {
    this.loading.set(true);

    try {
      const response = await this.api.getChefOrders();
      this.orders.set(response.orders || []);
    } finally {
      this.loading.set(false);
    }
  }

  private normalizePickerValue(value: string | string[] | null | undefined, fallback: string): string {
    if (Array.isArray(value)) {
      return typeof value[0] === 'string' ? value[0] : fallback;
    }

    return typeof value === 'string' && value ? value : fallback;
  }

  private normalizeDateValue(value: string, fallback: string): string {
    return value.includes('T') ? value.slice(0, 10) : value || fallback;
  }
}
