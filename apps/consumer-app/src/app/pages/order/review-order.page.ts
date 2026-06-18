import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { DESIGN_ASSETS } from '../../core/design';
import { ApiError, KhaltyApiService } from '../../core/khalty-api.service';
import { OrderDetail } from '../../core/models';
import { formatCurrency, formatDateTime } from '../../core/utils';
import { PageHeaderComponent } from '../../shared/page-header.component';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule, PageHeaderComponent],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell consumer-shell--tight" style="padding-bottom: 118px;">
        <app-page-header title="Review order" [subtitle]="reviewSubtitle()" [backLink]="orderBackLink()"></app-page-header>

        <div *ngIf="order() as currentOrder">
          <section class="surface-card" style="padding: 18px; margin-bottom: 18px;">
            <div class="meta-row">
              <div>
                <div style="font-size: 20px; font-weight: 900; color: var(--khalty-title);">{{ currentOrder.kitchenName || 'Kitchen' }}</div>
                <div class="muted" style="font-size: 14px; margin-top: 6px;">{{ currentOrder.items.length }} dishes · Cash on delivery</div>
              </div>
              <span class="pill" style="background: #fff3eb; color: var(--khalty-primary);">{{ formatCurrency(currentOrder.finalTotalAmount, currentOrder.currency) }}</span>
            </div>
          </section>

          <section class="surface-card" style="padding: 18px; margin-bottom: 18px;">
            <div class="meta-row" style="align-items: flex-start; margin-bottom: 16px;">
              <h2 class="section-title" style="font-size: 20px;">Rate {{ currentOrder.chefDisplayName || 'the chef' }}</h2>
              <div style="display: flex; gap: 2px;" aria-label="Chef rating">
                <button
                  *ngFor="let rating of ratingValues"
                  type="button"
                  [attr.aria-label]="'Rate chef ' + rating + ' stars'"
                  (click)="setChefRating(rating)"
                  style="border: 0; background: transparent; padding: 0; color: #eab23f; font-size: 26px; line-height: 1;"
                >
                  {{ rating <= chefRating() ? '★' : '☆' }}
                </button>
              </div>
            </div>

            <div class="chip-row">
              <button
                *ngFor="let tag of feedbackOptions"
                type="button"
                class="pill"
                [class.is-active]="isFeedbackSelected(tag)"
                (click)="toggleFeedbackTag(tag)"
              >
                {{ tag }}
              </button>
            </div>
          </section>

          <section class="surface-card" style="padding: 18px; margin-bottom: 18px;">
            <h2 class="section-title" style="font-size: 20px; margin-bottom: 14px;">Rate dishes</h2>

            <div *ngFor="let item of currentOrder.items; let isLast = last">
              <div class="meta-row" style="align-items: center;">
                <div style="display: flex; align-items: center; gap: 10px; min-width: 0;">
                  <img class="thumb-image thumb-image--small" [src]="item.imageUrl || fallbackImage" [alt]="item.itemName" />
                  <div style="min-width: 0;">
                    <div style="color: var(--khalty-title); font-size: 16px; font-weight: 800;">{{ item.itemName }}</div>
                    <div class="muted" style="font-size: 13px;">Qty {{ item.quantity }}</div>
                  </div>
                </div>
                <div style="display: flex; gap: 1px;" [attr.aria-label]="item.itemName + ' rating'">
                  <button
                    *ngFor="let rating of ratingValues"
                    type="button"
                    [attr.aria-label]="'Rate ' + item.itemName + ' ' + rating + ' stars'"
                    (click)="setItemRating(item.menuItemId, rating)"
                    style="border: 0; background: transparent; padding: 0; color: #eab23f; font-size: 18px; line-height: 1;"
                  >
                    {{ rating <= itemRating(item.menuItemId) ? '★' : '☆' }}
                  </button>
                </div>
              </div>
              <div *ngIf="!isLast" class="divider" style="margin: 14px 0;"></div>
            </div>
          </section>

          <section class="surface-card" style="padding: 18px;">
            <label for="review-note" class="section-title" style="font-size: 16px; display: block; margin-bottom: 8px;">Add a note</label>
            <textarea
              id="review-note"
              name="comment"
              class="textarea-shell"
              [(ngModel)]="comment"
              placeholder="Food arrived warm and packed neatly."
              style="min-height: 86px; background: transparent; padding: 0; border: 0; box-shadow: none;"
            ></textarea>
          </section>
        </div>

        <div *ngIf="errorMessage()" class="message-banner message-banner--error" style="margin-top: 16px;">
          {{ errorMessage() }}
        </div>

        <div class="sticky-cta">
          <button type="button" class="primary-button" [disabled]="submitting() || !order() || chefRating() === 0" (click)="submitReview()">
            {{ submitting() ? 'Submitting...' : 'Submit review' }}
          </button>
        </div>
      </div>
    </ion-content>
  `,
})
export class ReviewOrderPage {
  private readonly api = inject(KhaltyApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly order = signal<OrderDetail | null>(null);
  readonly chefRating = signal(5);
  readonly feedbackTags = signal<string[]>([]);
  readonly itemRatings = signal<Record<string, number>>({});
  readonly submitting = signal(false);
  readonly errorMessage = signal('');
  readonly ratingValues = [1, 2, 3, 4, 5];
  readonly feedbackOptions = ['Warm delivery', 'Fresh food', 'Careful packing'];
  readonly fallbackImage = DESIGN_ASSETS.plateHero;
  readonly formatCurrency = formatCurrency;

  comment = '';

  constructor() {
    void this.load();
  }

  reviewSubtitle(): string {
    const order = this.order();
    const orderId = order?.id.slice(0, 4).toUpperCase() || '0000';
    const deliveredAt = order?.deliveredAt ? ` · Delivered ${formatDateTime(order.deliveredAt)}` : '';

    return `Order #${orderId}${deliveredAt}`;
  }

  orderBackLink(): string {
    const orderId = this.route.snapshot.paramMap.get('orderId') || this.order()?.id;
    return orderId ? `/orders/${orderId}` : '/orders';
  }

  setChefRating(rating: number): void {
    this.chefRating.set(rating);
  }

  toggleFeedbackTag(tag: string): void {
    this.feedbackTags.update((tags) =>
      tags.includes(tag) ? tags.filter((candidate) => candidate !== tag) : [...tags, tag]
    );
  }

  isFeedbackSelected(tag: string): boolean {
    return this.feedbackTags().includes(tag);
  }

  setItemRating(menuItemId: string, rating: number): void {
    this.itemRatings.update((ratings) => ({
      ...ratings,
      [menuItemId]: rating,
    }));
  }

  itemRating(menuItemId: string): number {
    return this.itemRatings()[menuItemId] || 5;
  }

  async submitReview(): Promise<void> {
    const order = this.order();

    if (!order) {
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');

    try {
      await this.api.createOrderReview(order.id, {
        orderId: order.id,
        chefRating: this.chefRating(),
        feedbackTags: this.feedbackTags(),
        itemRatings: order.items.map((item) => ({
          menuItemId: item.menuItemId,
          rating: this.itemRating(item.menuItemId),
        })),
        comment: this.comment.trim() || undefined,
      });
      await this.router.navigate(['/orders', order.id]);
    } catch (error) {
      this.errorMessage.set(error instanceof ApiError ? error.message : 'Unable to submit your review.');
    } finally {
      this.submitting.set(false);
    }
  }

  private async load(): Promise<void> {
    this.errorMessage.set('');

    try {
      const orderId = this.route.snapshot.paramMap.get('orderId') || '';
      const order = await this.api.getOrder(orderId);
      const ratings = order.items.reduce<Record<string, number>>((accumulator, item) => {
        accumulator[item.menuItemId] = 5;
        return accumulator;
      }, {});

      this.order.set(order);
      this.itemRatings.set(ratings);
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Unable to load this order.');
    }
  }
}
