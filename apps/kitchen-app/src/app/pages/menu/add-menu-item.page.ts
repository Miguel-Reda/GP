import { CommonModule } from '@angular/common';
import { Component, ElementRef, ViewChild, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { readImageFileAsDataUrl } from '../../core/image-upload';
import { ApiError, KhaltyApiService } from '../../core/khalty-api.service';
import { MenuManagementRefreshService } from '../../core/menu-management-refresh.service';
import { MenuCategoryOption } from '../../core/models';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, IonicModule],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell consumer-shell--tight">
        <div class="meta-row" style="margin-bottom: 18px;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <a routerLink="/menu" class="icon-button" aria-label="Go back">
              <ion-icon name="chevron-back-outline"></ion-icon>
            </a>
            <div>
              <div style="font-size: 18px; color: var(--khalty-title);">New dish</div>
              <div class="muted" style="font-size: 14px;">Add a dish to the menu</div>
            </div>
          </div>
        </div>

        <section class="surface-card" style="display: block; padding: 16px;">
          <div style="font-size: 18px; margin-bottom: 6px; color: var(--khalty-title);">Add a menu item</div>
          <div class="muted" style="font-size: 14px; margin-bottom: 14px;">Upload a dish photo, then fill in what customers should see.</div>

          <input #fileInput type="file" accept="image/*" style="display: none;" (change)="onImageSelected($event)" />
          <button
            type="button"
            style="display: block; width: 100%; height: 196px; border-radius: 24px; background: linear-gradient(180deg, #f8e5de 0%, #fff9f7 100%); border: 1px solid rgba(126, 15, 29, 0.06); position: relative; overflow: hidden; margin-bottom: 14px; padding: 0;"
            (click)="openImagePicker()"
          >
            <img *ngIf="imagePreview()" [src]="imagePreview()!" alt="" style="width: 100%; height: 100%; object-fit: cover; display: block;" />
            <div style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;">
              <div style="background: rgba(255,255,255,0.92); border-radius: 999px; padding: 10px 14px; box-shadow: 0 10px 20px rgba(100, 15, 23, 0.1); display: inline-flex; align-items: center; gap: 8px;">
                <span style="width: 12px; height: 12px; border-radius: 999px; background: var(--khalty-primary); box-shadow: 0 0 0 4px rgba(127,15,31,0.08);"></span>
                <span style="font-size: 14px; color: var(--khalty-title);">Dish photo<br />Click to update</span>
              </div>
            </div>
          </button>

          <form (ngSubmit)="save()">
            <label class="field-label" for="new-dish-name">Dish name</label>
            <input id="new-dish-name" name="name" class="input-shell" [(ngModel)]="name" type="text" autocomplete="off" aria-label="Dish name" placeholder="Mixed grill tray" style="margin-bottom: 10px;" />

            <div class="field-label" id="new-dish-categories-label">Categories</div>
            <div class="chip-row" role="group" aria-labelledby="new-dish-categories-label" style="margin-bottom: 10px;">
              <button
                *ngFor="let category of categories()"
                type="button"
                class="pill"
                [class.is-active]="selectedCategoryId() === category.id"
                (click)="selectedCategoryId.set(category.id)"
              >
                {{ category.name }}
              </button>
            </div>

            <label class="field-label" for="new-dish-price">Price</label>
            <input id="new-dish-price" name="priceAmount" class="input-shell" [(ngModel)]="priceAmount" type="text" autocomplete="off" aria-label="Price" inputmode="decimal" placeholder="EGP 220" style="margin-bottom: 14px;" />

            <div *ngIf="errorMessage()" class="message-banner message-banner--error" style="margin-bottom: 14px;">{{ errorMessage() }}</div>
            <button type="submit" class="primary-button" [disabled]="saving() || !selectedCategoryId() || !name.trim()">{{ saving() ? 'Saving...' : 'Save item' }}</button>
          </form>
        </section>
      </div>
    </ion-content>
  `,
})
export class AddMenuItemPage {
  private readonly api = inject(KhaltyApiService);
  private readonly router = inject(Router);
  private readonly menuRefresh = inject(MenuManagementRefreshService);

  @ViewChild('fileInput') private readonly fileInput?: ElementRef<HTMLInputElement>;

  protected readonly categories = signal<MenuCategoryOption[]>([]);
  protected readonly selectedCategoryId = signal('');
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly imagePreview = signal<string | null>(null);
  protected name = '';
  protected priceAmount = '';

  constructor() {
    void this.load();
  }

  protected openImagePicker(): void {
    this.fileInput?.nativeElement.click();
  }

  protected async onImageSelected(event: Event): Promise<void> {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) {
      return;
    }

    try {
      this.imagePreview.set(await readImageFileAsDataUrl(file));
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Unable to load this image.');
    }
  }

  protected async save(): Promise<void> {
    this.saving.set(true);
    this.errorMessage.set('');

    try {
      await this.api.createMenuItem({
        menuCategoryId: this.selectedCategoryId(),
        name: this.name.trim(),
        priceAmount: Number.parseFloat(this.priceAmount.replace(/[^\d.]/g, '')) || 0,
        prepMinutes: 45,
        imageUrl: this.imagePreview() || undefined,
        ingredients: [],
      });
      this.menuRefresh.markChanged();
      void this.router.navigate(['/menu']);
    } catch (error) {
      this.errorMessage.set(error instanceof ApiError ? error.message : 'Unable to save menu item.');
    } finally {
      this.saving.set(false);
    }
  }

  private async load(): Promise<void> {
    try {
      const response = await this.api.getMenuItems();
      const categories = response.categories || [];
      this.categories.set(categories);
      if (categories.length > 0) {
        this.selectedCategoryId.set(categories[0].id);
      }
    } catch {
      this.categories.set([]);
    }
  }
}
