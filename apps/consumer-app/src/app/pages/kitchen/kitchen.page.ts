import { CommonModule } from '@angular/common';
import { Component, computed, ElementRef, inject, QueryList, signal, ViewChild, ViewChildren } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IonicModule, IonContent, ModalController } from '@ionic/angular';
import { CartStateService } from '../../core/cart-state.service';
import { ApiError, KhaltyApiService } from '../../core/khalty-api.service';
import { KitchenDetail, MenuItem, MenuSection } from '../../core/models';
import { buildSheetModalConfig } from '../../core/sheet-modal';
import { ToastService } from '../../core/toast.service';
import { filterMenuItems, formatCurrency } from '../../core/utils';
import { DishSheetComponent, DishSheetItem } from '../../shared/dish-sheet.component';
import { SvgIconComponent } from '../../shared/svg-icon.component';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule, RouterLink, SvgIconComponent],
  template: `
    <ion-content [fullscreen]="true" [scrollEvents]="true" (ionScroll)="onContentScroll($event)">
      <div class="consumer-shell">
        <div class="kitchen-header">
          <div style="display: flex; align-items: center; gap: 12px; min-width: 0;">
            <a class="icon-button" routerLink="/explore" aria-label="Go back">
              <app-svg-icon name="back" [size]="18"></app-svg-icon>
            </a>
            <div style="min-width: 0;">
              <div class="app-header__title">Kitchen</div>
              <div class="app-header__subtitle">{{ kitchen()?.name || 'Kitchen' }}</div>
            </div>
          </div>
          <div style="display: flex; align-items: center; gap: 10px;">
            <button
              type="button"
              class="icon-button"
              [class.icon-button--active]="isFavorite()"
              [attr.aria-label]="isFavorite() ? 'Remove from favorites' : 'Add to favorites'"
              (click)="toggleFavorite()"
            >
              <ion-icon [name]="isFavorite() ? 'heart' : 'heart-outline'"></ion-icon>
            </button>
            <button type="button" class="icon-button icon-button--badge" aria-label="Open cart" (click)="openCart()">
              <app-svg-icon name="cart" [size]="20"></app-svg-icon>
              <span *ngIf="cartItemCount()" class="icon-button__badge">{{ cartItemCount() }}</span>
            </button>
          </div>
        </div>

        <div *ngIf="loading()" style="display: flex; justify-content: center; padding-top: 48px;">
          <ion-spinner name="crescent"></ion-spinner>
        </div>

        <ng-container *ngIf="kitchen() as kitchenDetail">
          <section class="hero-banner" style="margin-bottom: 18px;">
            <div class="hero-banner__inner" style="align-items: flex-start;">
              <div style="flex: 1 1 auto;">
                <div style="font-size: 14px; font-weight: 800; color: rgba(255,255,255,0.9); margin-bottom: 6px;">{{ kitchenDetail.chefDisplayName }}</div>
                <div class="section-title section-title--xl" style="color: white; margin-bottom: 10px;">{{ kitchenDetail.name }}</div>
                <div style="font-size: 18px; line-height: 1.3; color: rgba(255,255,255,0.92);">
                  {{ kitchenDetail.description }}
                </div>
                <div class="chip-row" style="margin-top: 16px;">
                  <span class="pill--ghost">{{ kitchenDetail.averageRating || 4.7 }} rating</span>
                  <span class="pill--ghost">{{ formatCurrency(45) }} delivery fees</span>
                </div>
              </div>
              <img [src]="kitchenDetail.imageUrl" [alt]="kitchenDetail.name" style="width: 120px; height: 120px; border-radius: 30px; object-fit: cover;" />
            </div>
          </section>

          <section class="kitchen-sticky-panel">
            <input
              class="input-shell"
              [ngModel]="searchTerm()"
              (ngModelChange)="onSearchChange($event)"
              placeholder="Search kitchens"
            />

            <div class="kitchen-tags">
              <button
                *ngFor="let section of visibleSections()"
                type="button"
                class="pill"
                [class.is-active]="activeSection() === section.categorySlug"
                (click)="scrollToSection(section.categorySlug)"
              >
                {{ section.categoryLabel }}
              </button>
            </div>
          </section>

          <div style="display: flex; flex-direction: column; gap: 20px;">
            <section
              *ngFor="let section of visibleSections()"
              #sectionBlock
              class="kitchen-section"
              [attr.data-section]="section.categorySlug"
            >
              <div class="meta-row" style="margin-bottom: 14px;">
                <h2 class="section-title" style="font-size: 24px;">{{ section.categoryLabel }}</h2>
                <span class="muted">{{ section.items.length }} items</span>
              </div>

              <div style="display: flex; flex-direction: column; gap: 14px;">
                <article *ngFor="let item of section.items" class="list-card" (click)="openItem(item)" style="cursor: pointer;">
                  <img class="thumb-image" [src]="item.imageUrl" [alt]="item.name" />
                  <div style="flex: 1 1 auto; min-width: 0;">
                    <div style="color: var(--khalty-title); font-size: 18px; font-weight: 800;">{{ item.name }}</div>
                    <div class="muted" style="font-size: 14px; line-height: 1.4; margin-top: 4px;">{{ item.description }}</div>
                    <div class="price" style="margin-top: 12px;">{{ formatCurrency(item.priceAmount, item.currency) }}</div>
                  </div>
                  <button
                    type="button"
                    class="icon-button"
                    style="background: var(--khalty-primary); color: white;"
                    (click)="openItem(item, $event)"
                  >
                    <ion-icon name="add-outline"></ion-icon>
                  </button>
                </article>
              </div>
            </section>
          </div>
        </ng-container>

        <div *ngIf="errorMessage()" class="message-banner message-banner--error" style="margin-top: 16px;">
          {{ errorMessage() }}
        </div>
      </div>
    </ion-content>
  `,
})
export class KitchenPage {
  private readonly api = inject(KhaltyApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly modalController = inject(ModalController);
  private readonly cartState = inject(CartStateService);
  private readonly toast = inject(ToastService);

  @ViewChild(IonContent) private readonly content?: IonContent;
  @ViewChildren('sectionBlock') private readonly sectionBlocks?: QueryList<ElementRef<HTMLElement>>;

  readonly kitchen = signal<KitchenDetail | null>(null);
  readonly sections = signal<MenuSection[]>([]);
  readonly activeSection = signal('');
  readonly favoriteId = signal('');
  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly formatCurrency = formatCurrency;
  readonly cartItemCount = this.cartState.itemCount;

  readonly searchTerm = signal('');

  readonly visibleSections = computed(() =>
    this.sections()
      .map((section) => ({
        ...section,
        items: filterMenuItems(section.items, this.searchTerm()),
      }))
      .filter((section) => section.items.length > 0)
  );

  ionViewWillEnter(): void {
    void this.load();
  }

  isFavorite(): boolean {
    return Boolean(this.favoriteId());
  }

  onSearchChange(value: string): void {
    this.searchTerm.set(value);
    const firstSection = this.visibleSections()[0]?.categorySlug || '';
    this.activeSection.set(firstSection);
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set('');
    const kitchenId = this.route.snapshot.paramMap.get('kitchenId') || '';

    try {
      const [kitchen, sections, favorites] = await Promise.all([
        this.api.getKitchen(kitchenId),
        this.api.getKitchenMenu(kitchenId),
        this.api.listFavorites(),
        this.cartState.ensureLoaded(),
      ]);

      this.kitchen.set(kitchen);
      this.sections.set(sections);
      this.favoriteId.set(favorites.find((favorite) => favorite.kitchenId === kitchenId)?.id || '');
      this.activeSection.set(sections[0]?.categorySlug || '');
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Unable to load this kitchen.');
    } finally {
      this.loading.set(false);
    }
  }

  async toggleFavorite(): Promise<void> {
    const kitchen = this.kitchen();

    if (!kitchen) {
      return;
    }

    try {
      if (this.favoriteId()) {
        await this.api.deleteFavorite(this.favoriteId());
        this.favoriteId.set('');
        return;
      }

      const favorite = await this.api.createFavorite(kitchen.id);
      this.favoriteId.set(favorite.id);
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Unable to update favorites.');
    }
  }

  openCart(): void {
    void this.router.navigateByUrl('/cart');
  }

  async scrollToSection(sectionSlug: string): Promise<void> {
    const targetSection = this.sectionBlocks?.find(
      (candidate) => candidate.nativeElement.dataset['section'] === sectionSlug
    );

    if (!targetSection) {
      return;
    }

    this.activeSection.set(sectionSlug);
    await this.content?.scrollToPoint(0, Math.max(targetSection.nativeElement.offsetTop - 164, 0), 320);
  }

  onContentScroll(event: CustomEvent<{ scrollTop: number }>): void {
    const offsetTop = (event.detail?.scrollTop || 0) + 184;
    let nextActive = this.visibleSections()[0]?.categorySlug || '';

    for (const section of this.sectionBlocks?.toArray() || []) {
      if (section.nativeElement.offsetTop <= offsetTop) {
        nextActive = section.nativeElement.dataset['section'] || nextActive;
      }
    }

    if (nextActive && nextActive !== this.activeSection()) {
      this.activeSection.set(nextActive);
    }
  }

  async openItem(item: MenuItem, event?: Event): Promise<void> {
    event?.stopPropagation();
    const kitchen = this.kitchen();

    if (!item || !kitchen) {
      return;
    }

    this.errorMessage.set('');

    const modal = await this.modalController.create({
      component: DishSheetComponent,
      componentProps: {
        item: {
          id: item.id,
          kitchenId: kitchen.id,
          name: item.name,
          kitchenName: kitchen.name,
          description: item.description || null,
          priceAmount: item.priceAmount,
          currency: item.currency,
          imageUrl: item.imageUrl,
        } satisfies DishSheetItem,
        initialQuantity: Math.max(1, this.cartState.quantityFor(item.id)),
        initialSpecialRequest: this.cartState.noteFor(item.id),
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
        kitchenId: kitchen.id,
        menuItemId: item.id,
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
}
