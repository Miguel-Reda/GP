import { CommonModule } from '@angular/common';
import { Component, ElementRef, QueryList, ViewChild, ViewChildren, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule, IonContent } from '@ionic/angular';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { MenuManagementRefreshService } from '../../core/menu-management-refresh.service';
import { MenuCategoryGroup } from '../../core/models';
import { formatCurrency } from '../../core/utils';

@Component({
  standalone: true,
  imports: [CommonModule, RouterLink, IonicModule],
  template: `
    <ion-content [fullscreen]="true" [scrollEvents]="true" (ionScroll)="onContentScroll($event)">
      <div class="consumer-shell">
        <div class="meta-row" style="margin-bottom: 18px;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <a routerLink="/profile" class="icon-button" aria-label="Go back">
              <ion-icon name="chevron-back-outline"></ion-icon>
            </a>
            <div>
              <div style="font-size: 18px; font-weight: 900; color: var(--khalty-title);">Menu</div>
              <div class="muted" style="font-size: 12px;">Manage dishes customers can order</div>
            </div>
          </div>
        </div>

        <section class="list-card" style="padding: 18px; margin-bottom: 16px;">
          <div class="meta-row" style="width: 100%">
            <div>
              <div style="font-size: 54px; line-height: 0.9; font-weight: 900; color: var(--khalty-title);">{{ totalItems() }}</div>
              <div class="muted" style="font-size: 14px;">dishes · {{ activeItems() }} active · {{ pausedItems() }} paused</div>
            </div>
            <a routerLink="/menu/new" class="primary-button" style="width: auto; min-height: 36px; padding: 0 22px; border-radius: 18px; box-shadow: none;">Add dish</a>
          </div>
        </section>

        <section class="kitchen-sticky-panel">
          <div class="kitchen-tags">
            <button
              *ngFor="let group of visibleGroups()"
              type="button"
              class="pill"
              [class.is-active]="activeSection() === group.slug"
              (click)="scrollToSection(group.slug)"
            >
              {{ group.label }}
            </button>
          </div>
        </section>

        <div *ngIf="!loading() && visibleGroups().length === 0" class="message-banner" style="margin-top: 16px;">
          No dishes yet.
        </div>

        <div *ngIf="loading()" style="display: flex; justify-content: center; padding-top: 48px;">
          <ion-spinner name="crescent"></ion-spinner>
        </div>

        <div style="display: flex; flex-direction: column; gap: 20px;">
          <section
            *ngFor="let group of visibleGroups()"
            #sectionBlock
            class="kitchen-section"
            [attr.data-section]="group.slug"
          >
            <div class="meta-row" style="margin-bottom: 10px;">
              <h2 class="section-title" style="font-size: 18px;">{{ group.label }}</h2>
              <div class="muted" style="font-size: 14px;">{{ group.items.length }} items</div>
            </div>

            <article *ngFor="let item of group.items" class="list-card" style="padding: 14px; margin-bottom: 12px;">
              <img [src]="item.imageUrl || placeholderImage" alt="" class="thumb-image--small" />
              <div style="flex: 1 1 auto; min-width: 0;">
                <div style="font-size: 16px; font-weight: 800; color: var(--khalty-title);">{{ item.name }}</div>
                <div class="muted" style="font-size: 14px;">{{ formatCurrency(item.priceAmount) }} · {{ group.label }}</div>
                <div [style.color]="item.isAvailable ? '#3d7d5b' : '#8d706e'" style="font-size: 14px; margin-top: 4px;">{{ item.isAvailable ? 'Active' : 'Paused' }}</div>
              </div>
              <a [routerLink]="['/menu', item.id, 'edit']" class="secondary-button" style="width: auto; min-height: 42px; padding: 0 18px;">Edit</a>
            </article>
          </section>
        </div>
      </div>
    </ion-content>
  `,
})
export class MenuManagementPage {
  private readonly api = inject(KhaltyApiService);
  private readonly menuRefresh = inject(MenuManagementRefreshService);

  @ViewChild(IonContent) private readonly content?: IonContent;
  @ViewChildren('sectionBlock') private readonly sectionBlocks?: QueryList<ElementRef<HTMLElement>>;

  protected readonly loading = signal(true);
  protected readonly groups = signal<MenuCategoryGroup[]>([]);
  protected readonly activeSection = signal('');
  protected readonly placeholderImage = '/assets/3Y8D02V6PFNGCJDAT8JQ11F531.avif';

  constructor() {
    effect(() => {
      if (this.menuRefresh.revision() > 0) {
        void this.load();
      }
    });
  }

  ionViewWillEnter(): void {
    void this.load();
  }

  protected formatCurrency = formatCurrency;

  protected visibleGroups(): MenuCategoryGroup[] {
    return this.groups().filter((group) => group.items.length > 0);
  }

  protected totalItems(): number {
    return this.groups().reduce((sum, group) => sum + group.items.length, 0);
  }

  protected activeItems(): number {
    return this.groups().reduce((sum, group) => sum + group.items.filter((item) => item.isAvailable).length, 0);
  }

  protected pausedItems(): number {
    return this.totalItems() - this.activeItems();
  }

  protected async scrollToSection(sectionSlug: string): Promise<void> {
    const targetSection = this.sectionBlocks?.find(
      (candidate) => candidate.nativeElement.dataset['section'] === sectionSlug
    );

    if (!targetSection) {
      return;
    }

    this.activeSection.set(sectionSlug);
    await this.content?.scrollToPoint(0, Math.max(targetSection.nativeElement.offsetTop - 164, 0), 320);
  }

  protected onContentScroll(event: CustomEvent<{ scrollTop: number }>): void {
    const offsetTop = (event.detail?.scrollTop || 0) + 184;
    let nextActive = this.visibleGroups()[0]?.slug || '';

    for (const section of this.sectionBlocks?.toArray() || []) {
      if (section.nativeElement.offsetTop <= offsetTop) {
        nextActive = section.nativeElement.dataset['section'] || nextActive;
      }
    }

    if (nextActive && nextActive !== this.activeSection()) {
      this.activeSection.set(nextActive);
    }
  }

  private async load(): Promise<void> {
    this.loading.set(true);

    try {
      const response = await this.api.getMenuItems();
      const groups = this.api.mapMenuGroups(response.items || response.menuItems || []);
      this.groups.set(groups);
      this.activeSection.set(groups.find((group) => group.items.length > 0)?.slug || '');
    } finally {
      this.loading.set(false);
    }
  }
}
