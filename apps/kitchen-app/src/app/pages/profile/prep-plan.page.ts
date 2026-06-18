import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { PrepPlan } from '../../core/models';

@Component({
  standalone: true,
  imports: [CommonModule, RouterLink, IonicModule],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell consumer-shell--tight">
        <div class="meta-row" style="margin-bottom: 18px;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <a routerLink="/dashboard" class="icon-button" aria-label="Go back">
              <ion-icon name="chevron-back-outline"></ion-icon>
            </a>
            <div>
              <div style="font-size: 18px; color: var(--khalty-title);">Prep plan</div>
              <div class="muted" style="font-size: 14px;">Tomorrow production signals</div>
            </div>
          </div>
        </div>

        <div *ngIf="loading()" style="display: flex; flex-direction: column; gap: 14px;">
          <section class="list-card" style="display: block; padding: 16px; margin-bottom: 0;">
            <div style="width: 110px; height: 22px; border-radius: 11px; background: rgba(127, 15, 31, 0.08); margin-bottom: 10px;"></div>
            <div style="width: 180px; height: 16px; border-radius: 8px; background: rgba(127, 15, 31, 0.06); margin-bottom: 14px;"></div>
            <div class="grid-two">
              <div style="height: 96px; border-radius: 22px; background: rgba(255,247,244,0.84);"></div>
              <div style="height: 96px; border-radius: 22px; background: rgba(255,247,244,0.84);"></div>
            </div>
          </section>
          <section class="list-card" style="display: block; padding: 16px; margin-bottom: 0;">
            <div style="width: 140px; height: 22px; border-radius: 11px; background: rgba(127, 15, 31, 0.08); margin-bottom: 14px;"></div>
            <div *ngFor="let row of [1, 2, 3]; let last = last">
              <div class="meta-row">
                <div style="display: flex; align-items: center; gap: 12px;">
                  <div style="width: 50px; height: 50px; border-radius: 16px; background: rgba(127, 15, 31, 0.08);"></div>
                  <div>
                    <div style="width: 120px; height: 16px; border-radius: 8px; background: rgba(127, 15, 31, 0.08); margin-bottom: 8px;"></div>
                    <div style="width: 96px; height: 14px; border-radius: 7px; background: rgba(127, 15, 31, 0.05);"></div>
                  </div>
                </div>
              </div>
              <div *ngIf="!last" class="divider" style="margin: 12px 0;"></div>
            </div>
          </section>
        </div>

        <section *ngIf="!loading() && errorMessage()" class="list-card" style="display: block; padding: 16px;">
          <div style="font-size: 18px; font-weight: 900; color: var(--khalty-title); margin-bottom: 8px;">Prep plan is unavailable</div>
          <div class="muted" style="font-size: 14px;">{{ errorMessage() }}</div>
        </section>

        <section *ngIf="plan() as data" class="list-card" style="display: block; padding: 16px; margin-bottom: 14px;">
          <div style="font-size: 18px; font-weight: 900; color: var(--khalty-title); margin-bottom: 4px;">Forecast</div>
          <div class="muted" style="font-size: 14px; margin-bottom: 14px;">{{ formatForecastDate(data.forecastDate) }} · confidence {{ data.confidenceLabel }}</div>
          <div class="grid-two">
            <div style="min-height: 68px; display: flex; flex-direction: column; justify-content: center; padding: 12px; border-radius: 18px; background: #fff6f2; overflow: hidden;">
              <div class="muted" style="font-size: 11px; line-height: 14px; font-weight: 800; margin-bottom: 6px;">ORDERS</div>
              <div style="display: flex; align-items: baseline; gap: 3px; color: var(--khalty-title); white-space: nowrap;">
                <span data-testid="orders-forecast-value" style="font-size: 24px; line-height: 30px; font-weight: 900;">{{ data.ordersForecast }}</span>
                <span data-testid="orders-placed-value" style="font-size: 12px; line-height: 16px; font-weight: 900;">/{{ data.ordersPlaced }} placed</span>
              </div>
            </div>
            <div style="min-height: 68px; display: flex; flex-direction: column; justify-content: center; padding: 12px; border-radius: 18px; background: #fff6f2; overflow: hidden;">
              <div class="muted" style="font-size: 11px; line-height: 14px; font-weight: 800; margin-bottom: 6px;">PORTIONS</div>
              <div style="display: flex; align-items: baseline; gap: 3px; color: var(--khalty-title); white-space: nowrap;">
                <span data-testid="portions-forecast-value" style="font-size: 24px; line-height: 30px; font-weight: 900;">{{ data.portionsForecast }}</span>
                <span data-testid="portions-placed-value" style="font-size: 12px; line-height: 16px; font-weight: 900;">/{{ data.portionsPlaced }} placed</span>
              </div>
            </div>
          </div>
        </section>

        <section *ngIf="plan() as data" class="list-card" style="display: block; padding: 16px; margin-bottom: 14px;">
          <div style="font-size: 18px; font-weight: 900; color: var(--khalty-title); margin-bottom: 14px;">Dish forecast</div>
          <div *ngFor="let dish of data.dishes; let last = last">
            <div class="meta-row">
              <div style="display: flex; align-items: center; gap: 12px;">
                <img [src]="dish.imageUrl || placeholderImage" alt="" class="thumb-image--small" />
                <div>
                  <div style="font-size: 16px; font-weight: 800; color: var(--khalty-title);">{{ dish.name }}</div>
                  <div class="muted" style="font-size: 14px;">{{ dish.predictedCount }} predicted · {{ dish.placedCount }} placed</div>
                </div>
              </div>
            </div>
            <div *ngIf="!last" class="divider" style="margin: 12px 0;"></div>
          </div>
        </section>

        <section *ngIf="plan() as data" class="list-card" style="display: block; padding: 16px;">
          <div class="meta-row" style="margin-bottom: 14px;">
            <div style="font-size: 18px; font-weight: 900; color: var(--khalty-title);">Shopping list</div>
            <span class="pill" style="font-size: 12px;">AI-generated</span>
          </div>
          <div *ngIf="data.shoppingListError" style="padding: 12px 0;">
            <div style="font-size: 16px; font-weight: 900; color: var(--khalty-title); margin-bottom: 6px;">Shopping list unavailable</div>
            <div class="muted" style="font-size: 14px;">{{ data.shoppingListError }}</div>
          </div>
          <div *ngFor="let item of data.shoppingList" class="meta-row" style="margin-bottom: 10px;">
            <strong style="color: var(--khalty-title);">{{ item.name }}</strong>
            <span class="muted">{{ item.quantityLabel }}</span>
          </div>
        </section>
      </div>
    </ion-content>
  `,
})
export class PrepPlanPage {
  private readonly api = inject(KhaltyApiService);

  protected readonly plan = signal<PrepPlan | null>(null);
  protected readonly loading = signal(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly placeholderImage = '/assets/3Y8D02V6PFNGCJDAT8JQ11F531.avif';

  constructor() {
    void this.load();
  }

  protected formatForecastDate(value: string): string {
    const [year, month, day] = value.split('-').map(Number);
    const date = Number.isFinite(year) && Number.isFinite(month) && Number.isFinite(day)
      ? new Date(Date.UTC(year, month - 1, day))
      : new Date(value);

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(date);
  }

  private async load(): Promise<void> {
    try {
      this.plan.set(await this.api.getPrepPlan());
      this.errorMessage.set(null);
    } catch (error) {
      this.plan.set(null);
      this.errorMessage.set(error instanceof Error ? error.message : 'AI shopping list generation failed');
    } finally {
      this.loading.set(false);
    }
  }
}
