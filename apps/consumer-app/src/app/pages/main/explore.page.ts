import { CommonModule } from '@angular/common';
import { Component, inject, OnDestroy, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { CurrentAddressService } from '../../core/current-address.service';
import { KitchenSummary } from '../../core/models';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { formatCurrency, formatDistance } from '../../core/utils';
import { PageHeaderComponent } from '../../shared/page-header.component';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule, PageHeaderComponent],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell">
        <app-page-header title="Explore" subtitle="Find kitchens near you"></app-page-header>

        <input
          class="input-shell"
          [ngModel]="searchTerm()"
          (ngModelChange)="onSearchChange($event)"
          placeholder="Search kitchens"
          style="margin-bottom: 18px;"
        />

        <div class="chip-row" style="margin-bottom: 18px;">
          <button
            *ngFor="let category of categories"
            type="button"
            class="pill"
            [class.is-active]="selectedCategory() === category.slug"
            (click)="selectedCategory.set(category.slug)"
          >
            {{ category.label }}
          </button>
        </div>

        <div *ngIf="loading()" style="display: flex; justify-content: center; padding-top: 48px;">
          <ion-spinner name="crescent"></ion-spinner>
        </div>

        <div style="display: flex; flex-direction: column; gap: 14px;">
          <article *ngFor="let kitchen of kitchens()" class="list-card" (click)="openKitchen(kitchen.id)" style="cursor: pointer;">
            <img class="list-card__image" [src]="kitchen.imageUrl" [alt]="kitchen.name" />
            <div style="flex: 1 1 auto; min-width: 0;">
              <div style="color: #b35a57; font-size: 14px; font-weight: 700;">{{ kitchen.chefDisplayName }}</div>
              <div style="color: var(--khalty-title); font-size: 18px; font-weight: 800;">{{ kitchen.name }}</div>
              <div class="muted" style="font-size: 14px; margin-top: 6px;">
                {{ formatDistance(kitchen.distanceKm) }} · Min order {{ formatCurrency(kitchen.minimumOrderAmount) }}
              </div>
            </div>
          </article>
        </div>

        <div *ngIf="!loading() && kitchens().length === 0" class="message-banner" style="margin-top: 16px;">
          No kitchens matched your current search.
        </div>
      </div>
    </ion-content>
  `,
})
export class ExplorePage implements OnDestroy {
  private readonly api = inject(KhaltyApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly currentAddress = inject(CurrentAddressService);

  readonly categories = [
    { label: 'Trays', slug: 'trays' },
    { label: 'Chicken', slug: 'chicken' },
    { label: 'Dessert', slug: 'dessert' },
    { label: 'Grills', slug: 'grills' },
  ];
  readonly kitchens = signal<KitchenSummary[]>([]);
  readonly loading = signal(true);
  readonly selectedCategory = signal(this.route.snapshot.queryParamMap.get('category') || 'trays');
  readonly searchTerm = signal('');
  readonly formatCurrency = formatCurrency;
  readonly formatDistance = formatDistance;

  private searchDebounceId?: ReturnType<typeof setTimeout>;

  constructor() {
    void this.load();
  }

  ionViewWillEnter(): void {
    void this.load();
  }

  ngOnDestroy(): void {
    if (this.searchDebounceId) {
      clearTimeout(this.searchDebounceId);
    }
  }

  onSearchChange(value: string): void {
    this.searchTerm.set(value);

    if (this.searchDebounceId) {
      clearTimeout(this.searchDebounceId);
    }

    this.searchDebounceId = setTimeout(() => {
      void this.load();
    }, 180);
  }

  async load(): Promise<void> {
    this.loading.set(true);
    try {
      const addresses = await this.api.listAddresses();
      const selectedAddressId = this.currentAddress.resolveSelectedAddressId(addresses);
      const selectedAddress = addresses.find((address) => address.id === selectedAddressId);
      this.kitchens.set(
        await this.api.listNearbyKitchens(selectedAddress?.coordinates, {
          search: this.searchTerm(),
        })
      );
    } finally {
      this.loading.set(false);
    }
  }

  openKitchen(kitchenId: string): void {
    void this.router.navigate(['/kitchens', kitchenId]);
  }
}
