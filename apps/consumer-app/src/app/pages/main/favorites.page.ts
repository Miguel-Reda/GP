import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { FavoriteItem } from '../../core/models';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { PageHeaderComponent } from '../../shared/page-header.component';

@Component({
  standalone: true,
  imports: [CommonModule, IonicModule, PageHeaderComponent],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell">
        <app-page-header title="Favorites" subtitle="Saved kitchens for later" [rightText]="favorites().length + ' saved'"></app-page-header>

        <div style="display: flex; flex-direction: column; gap: 16px;">
          <article *ngFor="let favorite of favorites()" class="surface-card" style="padding: 14px;">
            <div style="display: flex; gap: 14px; align-items: center;">
              <img class="list-card__image" [src]="favorite.imageUrl" [alt]="favorite.kitchenName" />
              <div style="min-width: 0; flex: 1 1 auto;">
                <div style="color: #b35a57; font-size: 14px; font-weight: 700;">{{ favorite.chefDisplayName }}</div>
                <div style="color: var(--khalty-title); font-size: 18px; font-weight: 800;">{{ favorite.kitchenName }}</div>
                <div class="muted" style="font-size: 14px; margin-top: 6px;">{{ favorite.description || 'Saved kitchen for another day.' }}</div>
              </div>
            </div>

            <div class="meta-row" style="margin-top: 16px;">
              <button
                class="secondary-button"
                type="button"
                style="width: auto; min-width: 124px; min-height: 44px; border-radius: 22px; font-size: 14px; padding: 0 16px;"
                (click)="browseAgain(favorite.kitchenId)"
              >
                Browse again
              </button>
              <button
                class="secondary-button"
                type="button"
                style="width: auto; min-width: 96px; min-height: 44px; border-radius: 22px; font-size: 14px; padding: 0 16px;"
                (click)="removeFavorite(favorite.id)"
              >
                Remove
              </button>
            </div>
          </article>
        </div>
      </div>
    </ion-content>
  `,
})
export class FavoritesPage {
  private readonly api = inject(KhaltyApiService);
  private readonly router = inject(Router);

  readonly favorites = signal<FavoriteItem[]>([]);

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    this.favorites.set(await this.api.listFavorites());
  }

  browseAgain(kitchenId: string): void {
    void this.router.navigate(['/kitchens', kitchenId]);
  }

  async removeFavorite(favoriteId: string): Promise<void> {
    await this.api.deleteFavorite(favoriteId);
    this.favorites.update((favorites) => favorites.filter((favorite) => favorite.id !== favoriteId));
  }
}
