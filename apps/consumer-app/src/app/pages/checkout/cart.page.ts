import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { Address, Cart, CartItem, KitchenDetail, PricingQuote } from '../../core/models';
import { ApiError, KhaltyApiService } from '../../core/khalty-api.service';
import { CartStateService } from '../../core/cart-state.service';
import { CheckoutDraftService } from '../../core/checkout-draft.service';
import { CurrentAddressService } from '../../core/current-address.service';
import { DESIGN_ASSETS } from '../../core/design';
import { ToastService } from '../../core/toast.service';
import { formatCurrency, formatDateLabel, formatShortDate, isAddressWithinKitchenRadius } from '../../core/utils';
import { PageHeaderComponent } from '../../shared/page-header.component';

@Component({
  standalone: true,
  imports: [CommonModule, IonicModule, PageHeaderComponent],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell consumer-shell--tight" style="padding-bottom: 118px;">
        <app-page-header title="Cart" subtitle="Review your basket" [backLink]="backLink()"></app-page-header>

        <section class="hero-banner" style="padding: 18px; margin-bottom: 18px;">
          <div style="font-size: 14px; color: rgba(255,255,255,0.92); margin-bottom: 6px;">Plan your meal</div>
          <div class="section-title section-title--xl" style="color: white; max-width: 230px; margin-bottom: 10px;">Freshly prepared for you</div>
          <div class="chip-row">
            <span class="pill--ghost">{{ cart()?.items?.length || 0 }} items</span>
            <span class="pill--ghost">{{ formatCurrency(cart()?.subtotalAmount || 0) }} in subtotal</span>
          </div>
        </section>

        <section class="surface-card" style="padding: 18px; margin-bottom: 18px;">
          <h2 class="section-title" style="font-size: 20px; margin-bottom: 14px;">Delivery Address</h2>
          <div style="display: flex; flex-direction: column; gap: 12px;">
            <button
              *ngFor="let address of addresses()"
              type="button"
              class="list-card"
              [disabled]="isAddressDisabled(address)"
              [style.background]="selectedAddressId() === address.id ? 'var(--khalty-primary)' : '#fff'"
              [style.color]="selectedAddressId() === address.id ? '#FFF8F3' : 'var(--khalty-title)'"
              [style.boxShadow]="selectedAddressId() === address.id ? '0 18px 30px rgba(127,15,31,0.26)' : 'inset 0 0 0 1px rgba(126,35,53,0.08)'"
              [style.opacity]="isAddressDisabled(address) ? '0.46' : '1'"
              (click)="selectAddress(address)"
            >
              <div style="text-align: left;">
                <div style="font-size: 18px; font-weight: 800;">{{ address.label }}</div>
                <div
                  style="font-size: 15px;"
                  [style.color]="selectedAddressId() === address.id ? 'rgba(255,248,243,0.76)' : 'rgba(135,107,102,0.96)'"
                >
                  {{ address.addressLine1 }}, {{ address.city }}, {{ address.governorate }}
                </div>
                <div *ngIf="isAddressDisabled(address)" class="muted" style="font-size: 13px; margin-top: 6px;">
                  Outside this kitchen's delivery radius
                </div>
              </div>
            </button>
          </div>
        </section>

        <section class="surface-card" style="padding: 18px; margin-bottom: 18px;">
          <div class="meta-row" style="align-items: flex-start; margin-bottom: 14px;">
            <div>
              <h2 class="section-title" style="font-size: 20px; margin-bottom: 4px;">Order for</h2>
              <div class="section-copy">Tell us when to deliver your order</div>
            </div>
          </div>

          <div class="grid-two">
            <button
              type="button"
              class="surface-card"
              [style.background]="deliveryDate() === tomorrowDate() ? 'var(--khalty-primary)' : '#FFF7F2'"
              [style.color]="deliveryDate() === tomorrowDate() ? '#FFF8F3' : 'var(--khalty-title)'"
              [style.boxShadow]="deliveryDate() === tomorrowDate() ? '0 18px 30px rgba(127,15,31,0.26)' : 'inset 0 0 0 1px rgba(126,35,53,0.08)'"
              style="padding: 18px; text-align: left;"
              (click)="selectDeliveryDate(tomorrowDate())"
            >
              <div [style.color]="deliveryDate() === tomorrowDate() ? 'rgba(255,248,243,0.76)' : '#9A7A74'">Default</div>
              <div style="font-size: 16px; font-weight: 800; margin-top: 8px;">Tomorrow</div>
              <div [style.color]="deliveryDate() === tomorrowDate() ? 'rgba(255,248,243,0.86)' : '#8E6964'" style="margin-top: 4px;">
                {{ formatDateLabel(tomorrowDate()) }}
              </div>
            </button>
            <button
              type="button"
              class="surface-card"
              [style.background]="isCustomDateSelected() ? 'var(--khalty-primary)' : '#FFF7F2'"
              [style.color]="isCustomDateSelected() ? '#FFF8F3' : 'var(--khalty-title)'"
              [style.boxShadow]="isCustomDateSelected() ? '0 18px 30px rgba(127,15,31,0.26)' : 'inset 0 0 0 1px rgba(126,35,53,0.08)'"
              style="padding: 18px; text-align: left;"
              (click)="openDayPicker()"
            >
              <div [style.color]="isCustomDateSelected() ? 'rgba(255,248,243,0.76)' : '#9A7A74'">Or Pick a Date</div>
              <div style="font-size: 16px; font-weight: 800; margin-top: 8px;">{{ customDateTitle() }}</div>
              <div [style.color]="isCustomDateSelected() ? 'rgba(255,248,243,0.86)' : '#8E6964'" style="margin-top: 4px;">
                {{ customDateSubtitle() }}
              </div>
            </button>
          </div>
          <div *ngIf="dayClosedMessage()" class="message-banner message-banner--error" style="margin-top: 14px;">
            {{ dayClosedMessage() }}
          </div>
        </section>

        <section class="surface-card" style="padding: 18px; margin-bottom: 24px;" *ngIf="cart() as cartValue">
          <h2 class="section-title" style="font-size: 20px; margin-bottom: 14px;">Basket items</h2>
          <div style="display: flex; flex-direction: column; gap: 14px;">
            <div *ngFor="let item of cartValue.items; let isLast = last">
              <div class="meta-row" style="align-items: center;">
                <div style="display: flex; align-items: center; gap: 10px; flex: 1 1 auto; min-width: 0;">
                  <img class="thumb-image thumb-image--small" [src]="item.imageUrl || fallbackImage" [alt]="item.itemName" />
                  <div>
                    <div style="color: var(--khalty-title); font-size: 16px; font-weight: 800;">{{ item.itemName }}</div>
                    <div *ngIf="item.note" class="muted" style="font-size: 13px; margin-top: 3px;">{{ item.note }}</div>
                  </div>
                </div>
                <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 8px;">
                  <div class="price">{{ formatCurrency(item.unitPriceAmount * item.quantity) }}</div>
                  <div class="quantity-stepper quantity-stepper--compact">
                    <button type="button" (click)="changeQuantity(item, -1)">−</button>
                    <span class="quantity-stepper__count">{{ item.quantity }}</span>
                    <button type="button" style="background: var(--khalty-primary); color: #fff;" (click)="changeQuantity(item, 1)">+</button>
                  </div>
                </div>
              </div>
              <div *ngIf="!isLast" class="divider" style="margin-top: 14px;"></div>
            </div>
          </div>
        </section>

        <div *ngIf="errorMessage()" class="message-banner message-banner--error" style="margin-bottom: 16px;">
          {{ errorMessage() }}
        </div>

        <div class="sticky-cta">
          <button class="primary-button" type="button" [disabled]="!canContinueToCheckout()" (click)="continueToCheckout()">
            Continue to checkout
          </button>
        </div>
      </div>
    </ion-content>

    <ion-modal
      cssClass="khalty-sheet-modal"
      [isOpen]="dayPickerOpen()"
      [breakpoints]="sheetBreakpoints"
      [initialBreakpoint]="1"
      [handle]="true"
      handleBehavior="cycle"
      [backdropDismiss]="true"
      (didDismiss)="closeDayPicker()"
    >
      <ng-template>
        <div class="sheet-shell">
          <button type="button" class="icon-button" style="width: 36px; height: 36px; border-radius: 18px;" (click)="closeDayPicker()">
            <ion-icon name="close-outline"></ion-icon>
          </button>
          <section class="surface-card" style="padding: 16px; margin-top: 10px;">
            <div style="font-size: 20px; font-weight: 900; color: var(--khalty-title); margin-bottom: 16px;">Pick day</div>
            <ion-datetime
              class="khalty-sheet-datetime"
              presentation="date"
              [value]="dayPickerValue()"
              [min]="dateValueToPickerIso(tomorrowDate())"
              [max]="dateValueToPickerIso(offsetDate(29))"
              [preferWheel]="false"
              (ionChange)="onDayValueChange($event)"
            ></ion-datetime>
            <div class="grid-two" style="margin-top: 16px;">
              <button type="button" class="ghost-button" (click)="closeDayPicker()">Cancel</button>
              <button type="button" class="primary-button" (click)="applyDayPicker()">Apply</button>
            </div>
          </section>
        </div>
      </ng-template>
    </ion-modal>
  `,
})
export class CartPage {
  private readonly api = inject(KhaltyApiService);
  private readonly draft = inject(CheckoutDraftService);
  private readonly router = inject(Router);
  private readonly cartState = inject(CartStateService);
  private readonly currentAddress = inject(CurrentAddressService);
  private readonly toast = inject(ToastService);

  readonly cart = this.cartState.cart;
  readonly addresses = signal<Address[]>([]);
  readonly kitchen = signal<KitchenDetail | null>(null);
  readonly selectedAddressId = signal('');
  readonly deliveryDate = signal(this.tomorrowDate());
  readonly errorMessage = signal('');
  readonly dayClosedMessage = signal('');
  readonly quotePreview = signal<PricingQuote | null>(null);
  readonly dayPickerOpen = signal(false);
  readonly dayPickerValue = signal('');
  readonly formatCurrency = formatCurrency;
  readonly formatDateLabel = formatDateLabel;
  readonly formatShortDate = formatShortDate;
  readonly fallbackImage = DESIGN_ASSETS.plateHero;
  readonly sheetBreakpoints: [0, 1] = [0, 1];
  private emptyCartRedirecting = false;

  constructor() {
    void this.load();
  }

  ionViewWillEnter(): void {
    void this.load();
  }

  async load(): Promise<void> {
    try {
      await this.cartState.refresh();
      const currentCart = this.cart();
      if (!currentCart?.items.length) {
        await this.redirectForEmptyCart();
        return;
      }
      const [addresses, kitchen] = await Promise.all([
        this.api.listAddresses(),
        currentCart?.kitchenId ? this.api.getKitchen(currentCart.kitchenId) : Promise.resolve(null),
      ]);
      this.addresses.set(addresses);
      this.kitchen.set(kitchen);

      const draft = this.draft.draft();
      const preferredAddressId = this.resolvePreferredAddressId(addresses, draft?.consumerAddressId);
      this.selectedAddressId.set(preferredAddressId);
      this.deliveryDate.set(this.normalizeSelectableDate(draft?.deliveryDate));
      await this.refreshQuotePreview();
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Unable to load the cart.');
    }
  }

  tomorrowDate(): string {
    return this.offsetDate(1);
  }

  nextDate(): string {
    return this.offsetDate(2);
  }

  backLink(): string {
    const kitchenId = this.cart()?.kitchenId;
    return kitchenId ? `/kitchens/${kitchenId}` : '/home';
  }

  isCustomDateSelected(): boolean {
    return this.deliveryDate() !== this.tomorrowDate();
  }

  customDateTitle(): string {
    return this.isCustomDateSelected() ? this.weekdayLabel(this.deliveryDate()) : this.weekdayLabel(this.nextDate());
  }

  customDateSubtitle(): string {
    return formatShortDate(this.isCustomDateSelected() ? this.deliveryDate() : this.nextDate());
  }

  weekdayLabel(value: string): string {
    return new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(new Date(`${value}T12:00:00`));
  }

  kitchenName(cartValue: Cart): string {
    return cartValue.kitchenName || 'Selected kitchen';
  }

  async changeQuantity(item: CartItem, delta: number): Promise<void> {
    const cart = this.cart();

    if (!cart?.kitchenId) {
      return;
    }

    this.errorMessage.set('');

    try {
      await this.cartState.setItemQuantity({
        kitchenId: cart.kitchenId,
        menuItemId: item.menuItemId,
        quantity: item.quantity + delta,
      });

      if (!this.cart()?.items.length) {
        await this.redirectForEmptyCart();
      }
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Unable to update this item.');
    }
  }

  isAddressDisabled(address: Address): boolean {
    return !isAddressWithinKitchenRadius(address, this.kitchen());
  }

  selectAddress(address: Address): void {
    if (this.isAddressDisabled(address)) {
      return;
    }

    this.selectedAddressId.set(address.id);
    void this.refreshQuotePreview();
  }

  openDayPicker(): void {
    this.dayPickerValue.set(this.dateValueToPickerIso(this.deliveryDate()));
    this.dayPickerOpen.set(true);
  }

  closeDayPicker(): void {
    this.dayPickerOpen.set(false);
  }

  onDayValueChange(event: CustomEvent<{ value?: string | string[] | null }>): void {
    const value = event.detail.value;
    this.dayPickerValue.set(
      Array.isArray(value)
        ? String(value[0] || this.dateValueToPickerIso(this.deliveryDate()))
        : String(value || this.dateValueToPickerIso(this.deliveryDate()))
    );
  }

  async applyDayPicker(): Promise<void> {
    const nextDate = this.normalizeDateValue(this.dayPickerValue(), this.deliveryDate());
    this.deliveryDate.set(nextDate || this.tomorrowDate());
    this.closeDayPicker();
    await this.refreshQuotePreview();
  }

  canContinueToCheckout(): boolean {
    return Boolean(this.cart()) && !this.dayClosedMessage();
  }

  selectDeliveryDate(value: string): void {
    this.deliveryDate.set(this.normalizeSelectableDate(value));
    void this.refreshQuotePreview();
  }

  continueToCheckout(): void {
    if (!this.selectedAddressId()) {
      this.errorMessage.set('Choose a delivery address first.');
      return;
    }

    const selectedAddress = this.addresses().find((address) => address.id === this.selectedAddressId());

    if (selectedAddress && this.isAddressDisabled(selectedAddress)) {
      this.errorMessage.set('The selected address is outside this kitchen delivery radius.');
      return;
    }

    if (this.dayClosedMessage()) {
      this.errorMessage.set(this.dayClosedMessage());
      return;
    }

    this.currentAddress.setSelectedAddressId(this.selectedAddressId());
    this.draft.setDraft({
      consumerAddressId: this.selectedAddressId(),
      deliveryDate: this.deliveryDate(),
    });
    void this.router.navigateByUrl('/checkout');
  }

  protected offsetDate(days: number): string {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() + days);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  private resolvePreferredAddressId(addresses: Address[], draftAddressId?: string): string {
    const deliverableAddresses = addresses.filter((address) => !this.isAddressDisabled(address));
    const currentAddressId = this.currentAddress.resolveSelectedAddressId(addresses);

    if (deliverableAddresses.some((address) => address.id === currentAddressId)) {
      return currentAddressId;
    }

    if (draftAddressId && deliverableAddresses.some((address) => address.id === draftAddressId)) {
      return draftAddressId;
    }

    return deliverableAddresses[0]?.id || currentAddressId || draftAddressId || addresses[0]?.id || '';
  }

  private normalizeSelectableDate(value?: string): string {
    const fallback = this.tomorrowDate();

    if (!value) {
      return fallback;
    }

    return value < fallback ? fallback : value;
  }

  protected dateValueToPickerIso(value: string): string {
    return `${value}T12:00:00Z`;
  }

  private normalizeDateValue(value: string, fallback: string): string {
    if (!value) {
      return fallback;
    }

    return value.includes('T') ? value.slice(0, 10) : value;
  }

  private async refreshQuotePreview(): Promise<void> {
    const cart = this.cart();
    this.dayClosedMessage.set('');
    this.quotePreview.set(null);

    if (!cart?.kitchenId || !cart.items.length || !this.selectedAddressId()) {
      return;
    }

    try {
      const quote = await this.api.quote({
        kitchenId: cart.kitchenId,
        consumerAddressId: this.selectedAddressId(),
        cartVersion: cart.cartVersion,
        deliveryDate: this.deliveryDate(),
        items: cart.items.map((item) => ({
          menuItemId: item.menuItemId,
          quantity: item.quantity,
        })),
      });
      this.quotePreview.set(quote);
      this.errorMessage.set('');
    } catch (error) {
      this.quotePreview.set(null);
      if (error instanceof ApiError && error.status === 409 && error.message === 'Orders for this day are closed') {
        this.dayClosedMessage.set('Orders are closed for this delivery day. Pick another date to continue.');
        return;
      }

      this.errorMessage.set(error instanceof Error ? error.message : 'Unable to validate this delivery day.');
    }
  }

  private async redirectForEmptyCart(): Promise<void> {
    if (this.emptyCartRedirecting) {
      return;
    }

    this.emptyCartRedirecting = true;
    await this.toast.show('Your basket is empty.');
    await this.router.navigateByUrl('/home', { replaceUrl: true });
  }
}
