import { CommonModule } from '@angular/common';
import { Component, ElementRef, ViewChild, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { readImageFileAsDataUrl } from '../../core/image-upload';
import { ApiError, KhaltyApiService } from '../../core/khalty-api.service';
import { MenuManagementRefreshService } from '../../core/menu-management-refresh.service';
import { MenuCategoryOption, MenuItem } from '../../core/models';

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
              <div style="font-size: 18px; color: var(--khalty-title);">Edit dish</div>
              <div class="muted" style="font-size: 14px;">Update or pause menu item</div>
            </div>
          </div>
        </div>

        <section class="surface-card" style="display: block; padding: 16px;">
          <div style="font-size: 18px; margin-bottom: 6px; color: var(--khalty-title);">Update a menu item</div>
          <div class="muted" style="font-size: 14px; margin-bottom: 14px;">Change details, pause ordering, or remove this dish.</div>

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

          <form *ngIf="loaded()" (ngSubmit)="save()">
            <label class="field-label" for="edit-dish-name">Dish name</label>
            <input id="edit-dish-name" name="name" class="input-shell" [(ngModel)]="name" type="text" autocomplete="off" aria-label="Dish name" placeholder="Mixed grill tray" style="margin-bottom: 10px;" />

            <div class="field-label" id="edit-dish-categories-label">Categories</div>
            <div class="chip-row" role="group" aria-labelledby="edit-dish-categories-label" style="margin-bottom: 10px;">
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

            <label class="field-label" for="edit-dish-price">Price</label>
            <input id="edit-dish-price" name="priceAmount" class="input-shell" [(ngModel)]="priceAmount" type="text" autocomplete="off" aria-label="Price" inputmode="decimal" placeholder="EGP 220" style="margin-bottom: 18px;" />

            <div *ngIf="errorMessage()" class="message-banner message-banner--error" style="margin-bottom: 14px;">{{ errorMessage() }}</div>
            <button type="submit" class="primary-button" style="margin-bottom: 14px;" [disabled]="saving() || !selectedCategoryId() || !name.trim()">
              {{ saving() ? 'Saving...' : 'Save changes' }}
            </button>
          </form>

          <div class="grid-two" style="gap: 10px;">
            <button type="button" class="ghost-button" style="min-height: 42px;" [disabled]="saving() || !loaded()" (click)="remove()">Remove dish</button>
            <button type="button" class="secondary-button" style="min-height: 42px;" [disabled]="saving() || !loaded()" (click)="toggleAvailability()">
              {{ currentItem()?.isAvailable ? 'Deactivate item' : 'Activate item' }}
            </button>
          </div>
        </section>
      </div>
    </ion-content>
  `,
})
export class EditMenuItemPage {
  private readonly api = inject(KhaltyApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly menuRefresh = inject(MenuManagementRefreshService);

  @ViewChild('fileInput') private readonly fileInput?: ElementRef<HTMLInputElement>;

  protected readonly categories = signal<MenuCategoryOption[]>([]);
  protected readonly selectedCategoryId = signal('');
  protected readonly currentItem = signal<MenuItem | null>(null);
  protected readonly loaded = signal(false);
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
    const item = this.currentItem();
    if (!item) {
      return;
    }

    this.saving.set(true);
    this.errorMessage.set('');

    try {
      const updated = await this.api.updateMenuItem(item.id, {
        menuCategoryId: this.selectedCategoryId(),
        name: this.name.trim(),
        priceAmount: Number.parseFloat(this.priceAmount.replace(/[^\d.]/g, '')) || 0,
        prepMinutes: item.prepMinutes ?? 45,
        imageUrl: this.imagePreview(),
      });
      this.currentItem.set(updated);
      this.menuRefresh.markChanged();
      void this.router.navigate(['/menu']);
    } catch (error) {
      this.errorMessage.set(error instanceof ApiError ? error.message : 'Unable to save menu item.');
    } finally {
      this.saving.set(false);
    }
  }

  protected async toggleAvailability(): Promise<void> {
    const item = this.currentItem();
    if (!item) {
      return;
    }

    this.saving.set(true);
    this.errorMessage.set('');

    try {
      const updated = await this.api.updateMenuAvailability(item.id, {
        isAvailable: !item.isAvailable,
      });
      this.currentItem.set({
        ...item,
        ...updated,
        categoryName: item.categoryName,
        categorySlug: item.categorySlug,
        imageUrl: this.imagePreview() || item.imageUrl || null,
      });
      this.menuRefresh.markChanged();
    } catch (error) {
      this.errorMessage.set(error instanceof ApiError ? error.message : 'Unable to update availability.');
    } finally {
      this.saving.set(false);
    }
  }

  protected async remove(): Promise<void> {
    const item = this.currentItem();
    if (!item) {
      return;
    }

    if (typeof window !== 'undefined' && !window.confirm(`Remove ${item.name} from the menu?`)) {
      return;
    }

    this.saving.set(true);
    this.errorMessage.set('');

    try {
      await this.api.deleteMenuItem(item.id);
      this.menuRefresh.markChanged();
      void this.router.navigate(['/menu']);
    } catch (error) {
      this.errorMessage.set(error instanceof ApiError ? error.message : 'Unable to remove menu item.');
    } finally {
      this.saving.set(false);
    }
  }

  private async load(): Promise<void> {
    const menuItemId = this.route.snapshot.paramMap.get('menuItemId');
    if (!menuItemId) {
      return;
    }

    try {
      const response = await this.api.getMenuItems();
      const categories = response.categories || [];
      const items = response.items || response.menuItems || [];
      const item = items.find((candidate) => candidate.id === menuItemId) || null;

      this.categories.set(categories);
      this.currentItem.set(item);

      if (item) {
        this.name = item.name;
        this.priceAmount = String(item.priceAmount);
        this.imagePreview.set(item.imageUrl || null);
        this.selectedCategoryId.set(item.menuCategoryId || categories.find((category) => category.slug === item.categorySlug)?.id || '');
      } else if (categories.length > 0) {
        this.selectedCategoryId.set(categories[0].id);
      }
    } finally {
      this.loaded.set(true);
    }
  }
}
