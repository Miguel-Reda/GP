import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule, ModalController } from '@ionic/angular';
import { CurrentAddressService } from '../../core/current-address.service';
import { CartStateService } from '../../core/cart-state.service';
import { Address, HomeResponse } from '../../core/models';
import { ApiError, KhaltyApiService } from '../../core/khalty-api.service';
import { QUICK_CATEGORY_ICONS } from '../../core/design';
import { buildSheetModalConfig } from '../../core/sheet-modal';
import { ToastService } from '../../core/toast.service';
import { formatCurrency, formatDistance } from '../../core/utils';
import { AddressPickerSheetComponent } from '../../shared/address-picker-sheet.component';
import { DishSheetComponent, DishSheetItem } from '../../shared/dish-sheet.component';
import { SvgIconComponent } from '../../shared/svg-icon.component';

@Component({
  standalone: true,
  imports: [CommonModule, RouterLink, IonicModule, SvgIconComponent],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell">
        <div class="home-header">
          <button type="button" class="home-header__action" (click)="openExplore()" aria-label="Search kitchens">
            <app-svg-icon name="search" [size]="20"></app-svg-icon>
          </button>
          <button type="button" class="home-header__location" (click)="openAddressPicker()">
            <div class="home-header__eyebrow">
              <app-svg-icon name="pin" [size]="12"></app-svg-icon>
              <span>Current location</span>
            </div>
            <div class="home-header__title">{{ locationLabel() }}</div>
          </button>
          <a class="home-header__action home-header__action--badge" routerLink="/cart" aria-label="Open cart">
            <app-svg-icon name="cart" [size]="20"></app-svg-icon>
            <span *ngIf="cartItemCount()" class="icon-button__badge">{{ cartItemCount() }}</span>
          </a>
        </div>

        <div *ngIf="loading()" style="display: flex; justify-content: center; padding-top: 48px;">
          <ion-spinner name="crescent"></ion-spinner>
        </div>

        <ng-container *ngIf="home() as page">
          <section class="hero-banner" style="margin-bottom: 20px;">
            <div class="hero-banner__inner">
              <div style="flex: 1 1 auto;">
                <div class="section-title" style="color: white; font-size: 20px; line-height: 1.05;">Tomorrow's homemade picks.</div>
              </div>
              <img
                [src]="page.selectedKitchen?.imageUrl || page.featuredDishes[0]?.imageUrl"
                alt=""
                style="width: 120px; height: 100px; border-radius: 28px; object-fit: cover;"
              />
            </div>
          </section>

          <div class="chip-row" style="margin-bottom: 22px;">
            <button
              *ngFor="let category of page.quickCategories"
              type="button"
              class="chip-card"
              (click)="openCategory(category.slug)"
            >
              <span class="chip-card__icon">
                <app-svg-icon [name]="iconForCategory(category.icon)" [size]="20"></app-svg-icon>
              </span>
              <span>{{ category.label }}</span>
            </button>
          </div>

          <div class="meta-row" style="margin-bottom: 14px;">
            <h2 class="section-title">Featured dishes</h2>
            <a class="muted" (click)="openCategory('')">See all</a>
          </div>

          <div class="grid-two" style="margin-bottom: 22px;">
            <article
              *ngFor="let dish of page.featuredDishes"
              class="surface-card"
              style="padding: 12px;"
              (click)="openFeaturedDish(dish)"
            >
              <img [src]="dish.imageUrl" [alt]="dish.name" style="width: 100%; height: 122px; border-radius: 22px; object-fit: cover; display: block;" />
              <div style="height: 12px;"></div>
              <div style="color: var(--khalty-title); font-size: 16px; font-weight: 800;">{{ dish.name }}</div>
              <div class="muted" style="font-size: 13px; margin-top: 4px;">{{ dish.kitchenName }}</div>
              <div class="meta-row" style="margin-top: 12px;">
                <div class="muted" style="font-size: 14px;">★ {{ dish.rating }} · {{ formatCurrency(dish.priceAmount, dish.currency) }}</div>
                <button
                  type="button"
                  class="icon-button"
                  style="background: var(--khalty-primary); color: white;"
                  (click)="openFeaturedDish(dish, $event)"
                >
                  <app-svg-icon name="plus" [size]="14"></app-svg-icon>
                </button>
              </div>
            </article>
          </div>

          <div class="meta-row" style="margin-bottom: 14px;">
            <h2 class="section-title">Nearby kitchens</h2>
            <a class="muted" routerLink="/explore">See all</a>
          </div>

          <div style="display: flex; flex-direction: column; gap: 14px;">
            <article
              *ngFor="let kitchen of page.nearbyKitchens"
              class="list-card"
              (click)="openKitchen(kitchen.id)"
              style="cursor: pointer;"
            >
              <img class="list-card__image" [src]="kitchen.imageUrl" [alt]="kitchen.name" />
              <div style="flex: 1 1 auto; min-width: 0;">
                <div style="color: var(--khalty-title); font-size: 14px; font-weight: 700;">{{ kitchen.chefDisplayName }}</div>
                <div style="color: var(--khalty-title); font-size: 17px; font-weight: 800;">{{ kitchen.name }}</div>
                <div class="muted" style="font-size: 14px; margin-top: 6px;">
                  {{ formatDistance(kitchen.distanceKm) }} · Min order {{ formatCurrency(kitchen.minimumOrderAmount) }}
                </div>
              </div>
            </article>
          </div>
        </ng-container>

        <div *ngIf="errorMessage()" class="message-banner message-banner--error" style="margin-top: 16px;">
          {{ errorMessage() }}
        </div>
      </div>
    </ion-content>
  `,
})
export class HomePage {
  private readonly api = inject(KhaltyApiService);
  private readonly router = inject(Router);
  private readonly modalController = inject(ModalController);
  private readonly cartState = inject(CartStateService);
  private readonly currentAddress = inject(CurrentAddressService);
  private readonly toast = inject(ToastService);

  readonly home = signal<HomeResponse | null>(null);
  readonly addresses = signal<Address[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly cartItemCount = this.cartState.itemCount;
  readonly formatCurrency = formatCurrency;
  readonly formatDistance = formatDistance;

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set('');

    try {
      const [addresses] = await Promise.all([this.api.listAddresses(), this.cartState.ensureLoaded()]);
      const selectedAddressId = this.currentAddress.resolveSelectedAddressId(addresses);
      const selectedAddress = addresses.find((address) => address.id === selectedAddressId);
      const home = await this.api.getHome(selectedAddress?.coordinates);
      this.home.set(home);
      this.addresses.set(addresses);
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Unable to load your home feed.');
    } finally {
      this.loading.set(false);
    }
  }

  locationLabel(): string {
    const selectedAddress = this.addresses().find((address) => address.id === this.currentAddress.selectedAddressId());

    if (selectedAddress) {
      return [selectedAddress.label, selectedAddress.city].filter(Boolean).join(', ');
    }

    return this.home()?.currentLocationLabel || 'Maadi, Cairo';
  }

  iconForCategory(slug: string): string {
    return QUICK_CATEGORY_ICONS[slug] || 'trays';
  }

  openKitchen(kitchenId: string): void {
    void this.router.navigate(['/kitchens', kitchenId]);
  }

  openCategory(category: string): void {
    void this.router.navigate(['/explore'], {
      queryParams: category ? { category } : undefined,
    });
  }

  openExplore(): void {
    void this.router.navigate(['/explore']);
  }

  async openFeaturedDish(dish: HomeResponse['featuredDishes'][number], event?: Event): Promise<void> {
    event?.stopPropagation();
    this.errorMessage.set('');

    const modal = await this.modalController.create({
      component: DishSheetComponent,
      componentProps: {
        item: {
          id: dish.id,
          kitchenId: dish.kitchenId,
          name: dish.name,
          kitchenName: dish.kitchenName,
          description: dish.description || null,
          priceAmount: dish.priceAmount,
          currency: dish.currency,
          imageUrl: dish.imageUrl,
        } satisfies DishSheetItem,
        initialQuantity: Math.max(1, this.cartState.quantityFor(dish.id)),
        initialSpecialRequest: this.cartState.noteFor(dish.id),
      },
      ...buildSheetModalConfig(),
    });

    await modal.present();
    const { data, role } = await modal.onWillDismiss<{ quantity: number; specialRequest?: string }>();

    if (role !== 'confirm' || !data) {
      return;
    }

    try {
      await this.cartState.setItemQuantity({
        kitchenId: dish.kitchenId,
        menuItemId: dish.id,
        quantity: data.quantity,
        note: data.specialRequest || '',
      });
    } catch (error) {
      if (error instanceof ApiError && error.code === 'CART_KITCHEN_CONFLICT') {
        await this.toast.show(error.message);
        return;
      }

      this.errorMessage.set(error instanceof Error ? error.message : 'Unable to update your basket.');
    }
  }

  async openAddressPicker(): Promise<void> {
    if (!this.addresses().length) {
      return;
    }

    const modal = await this.modalController.create({
      component: AddressPickerSheetComponent,
      componentProps: {
        addresses: this.addresses(),
        selectedAddressId: this.currentAddress.resolveSelectedAddressId(this.addresses()),
      },
      ...buildSheetModalConfig(),
    });

    await modal.present();
    const { data, role } = await modal.onWillDismiss<Address>();

    if (role === 'confirm' && data?.id) {
      this.currentAddress.setSelectedAddressId(data.id);
      await this.load();
    }
  }
}
