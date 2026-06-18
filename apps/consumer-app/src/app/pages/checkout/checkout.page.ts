import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { Cart, PricingQuote } from '../../core/models';
import { CartStateService } from '../../core/cart-state.service';
import { CheckoutDraftService } from '../../core/checkout-draft.service';
import { DESIGN_ASSETS } from '../../core/design';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { formatCurrency, formatShortDate } from '../../core/utils';
import { PageHeaderComponent } from '../../shared/page-header.component';

@Component({
  standalone: true,
  imports: [CommonModule, IonicModule, PageHeaderComponent],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell consumer-shell--tight" style="padding-bottom: 118px;">
        <app-page-header title="Checkout" subtitle="Final confirmation" backLink="/cart"></app-page-header>

        <section class="soft-card" style="padding: 18px; margin-bottom: 18px;" *ngIf="draftDate() as selectedDate">
          <div class="meta-row" style="align-items: flex-start;">
            <div>
              <h2 class="section-title" style="font-size: 20px; margin-bottom: 8px;">Before you place it</h2>
              <div class="section-copy">The order is scheduled for another day and payment stays on delivery.</div>
            </div>
            <div
              style="background: #fff0ea; color: #c85148; border-radius: 14px; min-height: 28px; padding: 0 12px; display: inline-flex; align-items: center; font-size: 11px; font-weight: 700; white-space: nowrap; flex-shrink: 0;"
            >
              {{ formatShortDate(selectedDate) }}
            </div>
          </div>
        </section>

        <section class="surface-card" style="padding: 18px; margin-bottom: 18px;">
          <h2 class="section-title" style="font-size: 20px; margin-bottom: 16px;">Payment</h2>
          <div class="list-card" style="box-shadow: none; background: transparent; padding: 0;">
            <div class="icon-button" style="background: rgba(127, 15, 31, 0.06); color: var(--khalty-primary);">$</div>
            <div>
              <div style="color: var(--khalty-title); font-size: 18px; font-weight: 800;">Cash on delivery</div>
              <div class="muted">Keep it simple and pay at the door tomorrow.</div>
            </div>
          </div>
        </section>

        <section class="surface-card" style="padding: 18px; margin-bottom: 18px;" *ngIf="cart() as cartValue">
          <h2 class="section-title" style="font-size: 20px; margin-bottom: 14px;">Basket items</h2>
          <div style="display: flex; flex-direction: column; gap: 14px;">
            <div *ngFor="let item of cartValue.items; let isLast = last">
              <div class="meta-row" style="align-items: center;" [style.opacity]="quoteItem(item.menuItemId)?.isSoldOut ? '0.42' : '1'">
                <div style="display: flex; align-items: center; gap: 10px; flex: 1 1 auto; min-width: 0;">
                  <img class="thumb-image thumb-image--small" [src]="item.imageUrl || fallbackImage" [alt]="item.itemName" />
                  <div>
                    <div style="color: var(--khalty-title); font-size: 18px; font-weight: 800;">{{ item.itemName }}</div>
                    <div class="muted" style="font-size: 13px; margin-top: 4px;">
                      <ng-container *ngIf="quoteItem(item.menuItemId)?.isSoldOut; else availableRow">Sold out for the selected day</ng-container>
                      <ng-template #availableRow>{{ item.quantity }}x ready for checkout</ng-template>
                    </div>
                  </div>
                </div>
                <div class="price">{{ formatCurrency(item.unitPriceAmount * soldInQuantity(item.menuItemId, item.quantity)) }}</div>
              </div>
              <div *ngIf="!isLast" class="divider" style="margin-top: 14px;"></div>
            </div>
          </div>
        </section>

        <section class="surface-card" style="padding: 18px; margin-bottom: 18px;" *ngIf="quote() as currentQuote">
          <h2 class="section-title" style="font-size: 20px; margin-bottom: 14px;">Total breakdown</h2>
          <div class="meta-row"><span class="muted">Subtotal</span><span class="muted">{{ formatCurrency(currentQuote.subtotalAmount) }}</span></div>
          <div class="meta-row" style="margin-top: 12px;"><span class="muted">Delivery fee</span><span class="muted">{{ formatCurrency(currentQuote.deliveryFeeAmount) }}</span></div>
          <div class="meta-row" style="margin-top: 12px;"><span class="muted">Platform fee</span><span class="muted">{{ formatCurrency(currentQuote.platformFeeAmount) }}</span></div>
          <div class="divider" style="margin: 14px 0;"></div>
          <div class="meta-row"><span class="section-title" style="font-size: 18px;">Total</span><span class="section-title" style="font-size: 18px;">{{ formatCurrency(currentQuote.finalTotalAmount) }}</span></div>
        </section>

        <section class="soft-card" style="padding: 18px;">
          <h2 class="section-title" style="font-size: 20px; margin-bottom: 10px;">What happens next</h2>
          <div class="section-copy">Once placed, Khalty sends your order to the kitchen to prepare it for your chosen delivery date.</div>
        </section>

        <div *ngIf="hasSoldOutItems() && canPlaceOrder()" class="message-banner" style="margin-top: 16px; background: rgba(255, 205, 166, 0.28); color: var(--khalty-title);">
          Some dishes are out of stock. Placing this order will continue with the available items only.
        </div>

        <div *ngIf="hasSoldOutItems() && !canPlaceOrder()" class="message-banner message-banner--error" style="margin-top: 16px;">
          All basket items are sold out for the selected day.
        </div>

        <div *ngIf="errorMessage()" class="message-banner message-banner--error" style="margin-top: 16px;">
          {{ errorMessage() }}
        </div>

        <div class="sticky-cta">
          <button
            class="primary-button"
            type="button"
            [disabled]="loading() || !quote() || !canPlaceOrder()"
            (click)="placeOrder()"
            style="justify-content: space-between; padding: 0 18px;"
          >
            <ion-spinner *ngIf="loading()" name="crescent"></ion-spinner>
            <span>{{ loading() ? 'Placing order...' : 'Place order' }}</span>
            <span
              *ngIf="quote()"
              style="display: flex; flex-direction: column; align-items: flex-end; line-height: 1.05; margin-left: auto;"
            >
              <span style="font-size: 11px; font-weight: 600; color: rgba(255,248,243,0.74);">Total</span>
              <span>{{ formatCurrency(quote()!.finalTotalAmount) }}</span>
            </span>
          </button>
        </div>
      </div>
    </ion-content>
  `,
})
export class CheckoutPage {
  private readonly api = inject(KhaltyApiService);
  private readonly draft = inject(CheckoutDraftService);
  private readonly router = inject(Router);
  private readonly cartState = inject(CartStateService);

  readonly loading = signal(false);
  readonly errorMessage = signal('');
  readonly quote = signal<PricingQuote | null>(null);
  readonly cart = this.cartState.cart;
  readonly formatCurrency = formatCurrency;
  readonly formatShortDate = formatShortDate;
  readonly fallbackImage = DESIGN_ASSETS.plateHero;

  constructor() {
    void this.load();
  }

  ionViewWillEnter(): void {
    void this.load();
  }

  draftDate(): string {
    return this.draft.draft()?.deliveryDate || '';
  }

  async load(): Promise<void> {
    const checkoutDraft = this.draft.draft();

    if (!checkoutDraft) {
      await this.router.navigateByUrl('/cart');
      return;
    }

    try {
      const cart = await this.cartState.ensureLoaded();

      if (!cart || !cart.kitchenId || cart.items.length === 0) {
        await this.router.navigateByUrl('/cart');
        return;
      }

      this.quote.set(await this.buildQuoteForCart(cart, checkoutDraft.consumerAddressId, checkoutDraft.deliveryDate));
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Unable to prepare checkout.');
    }
  }

  quoteItem(menuItemId: string): PricingQuote['items'][number] | undefined {
    return this.quote()?.items.find((item) => item.menuItemId === menuItemId);
  }

  soldInQuantity(menuItemId: string, fallbackQuantity: number): number {
    return this.quoteItem(menuItemId)?.availableQuantity ?? fallbackQuantity;
  }

  hasSoldOutItems(): boolean {
    return Boolean(this.quote()?.items.some((item) => item.isSoldOut));
  }

  canPlaceOrder(): boolean {
    return Boolean(this.quote()?.canPlaceOrder);
  }

  async placeOrder(): Promise<void> {
    const cart = this.cart();
    const quote = this.quote();
    const draft = this.draft.draft();

    if (!cart || !cart.kitchenId || !quote || !draft) {
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    try {
      let currentCart: Cart | null = cart;
      let currentQuote = quote;

      if (quote.items.some((item) => item.isSoldOut)) {
        currentCart = await this.cartState.replaceItems({
          kitchenId: cart.kitchenId,
          items: quote.items
            .filter((item) => item.availableQuantity > 0)
            .map((item) => ({
              menuItemId: item.menuItemId,
              quantity: item.availableQuantity,
            })),
        });

        if (!currentCart || !currentCart.items.length) {
          this.errorMessage.set('All basket items are sold out for the selected day.');
          return;
        }

        currentQuote = await this.buildQuoteForCart(currentCart, draft.consumerAddressId, draft.deliveryDate);
        this.quote.set(currentQuote);
      }

      const order = await this.api.placeOrder({
        kitchenId: currentCart!.kitchenId!,
        consumerAddressId: draft.consumerAddressId,
        cartVersion: currentCart!.cartVersion,
        deliveryDate: draft.deliveryDate,
        quoteHash: currentQuote.quoteHash,
        quoteExpiresAt: currentQuote.expiresAt,
        paymentMethod: 'cash_on_delivery',
      });
      this.draft.setDraft(null);
      this.cartState.setCart(null);
      await this.router.navigate(['/orders', order.id]);
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Unable to place the order.');
    } finally {
      this.loading.set(false);
    }
  }

  private buildQuoteForCart(
    cart: Cart,
    consumerAddressId: string,
    deliveryDate: string
  ): Promise<PricingQuote> {
    return this.api.quote({
      kitchenId: cart.kitchenId!,
      consumerAddressId,
      cartVersion: cart.cartVersion,
      deliveryDate,
      items: cart.items.map((item) => ({
        menuItemId: item.menuItemId,
        quantity: item.quantity,
      })),
    });
  }
}
