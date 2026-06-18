import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { ApiError, KhaltyApiService } from '../../core/khalty-api.service';
import { CapacityDay, CapacityDishLimit } from '../../core/models';
import { formatCompactDate, formatTimeLabel } from '../../core/utils';

@Component({
  standalone: true,
  imports: [CommonModule, RouterLink, IonicModule],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell consumer-shell--tight" style="padding-bottom: 124px;">
        <div class="meta-row" style="margin-bottom: 18px;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <a routerLink="/profile" class="icon-button" aria-label="Go back">
              <ion-icon name="chevron-back-outline"></ion-icon>
            </a>
            <div>
              <div style="font-size: 18px; color: var(--khalty-title);">Capacity</div>
              <div class="muted" style="font-size: 14px;">Set daily cooking limits</div>
            </div>
          </div>
        </div>

        <div class="grid-two" style="grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-bottom: 16px;">
          <button type="button" class="pill" [class.is-active]="isTodaySelected()" (click)="switchToDate(offsetDate(0))">Today</button>
          <button type="button" class="pill" [class.is-active]="isTomorrowSelected()" (click)="switchToDate(offsetDate(1))">Tomorrow</button>
          <button type="button" class="pill" [class.is-active]="isPickDaySelected()" (click)="openDayPicker()">{{ pickDayLabel() }}</button>
        </div>

        <div *ngIf="loading()" style="display: flex; justify-content: center; padding-top: 48px;">
          <ion-spinner name="crescent"></ion-spinner>
        </div>

        <ng-container *ngIf="!loading()">
          <section class="surface-card" style="display: block; padding: 16px; margin-bottom: 14px;">
            <div style="font-size: 18px; font-weight: 900; color: var(--khalty-title); margin-bottom: 14px;">{{ sectionTitle() }}</div>
            <div style="padding: 16px; border-radius: 24px; background: rgba(255,247,244,0.84); margin-bottom: 12px;">
              <div class="muted" style="font-size: 12px; font-weight: 800;">MAX PORTIONS</div>
              <div style="font-size: 22px; font-weight: 900; color: var(--khalty-title);">{{ selectedMaxPortions() }}</div>
            </div>
            <div
              class="meta-row"
              style="width: 100%; padding: 16px; border-radius: 24px; background: rgba(255,247,244,0.84); margin-bottom: 14px; border: 0; position: relative;"
              (click)="openTimePicker()"
            >
              <div style="text-align: left;">
                <div style="font-size: 16px; font-weight: 800; color: var(--khalty-title);">Order cutoff</div>
                <div class="muted" style="font-size: 14px;">Customers can order until</div>
              </div>
              <strong style="font-size: 18px; color: var(--khalty-title);">{{ formatTimeLabel(draftCutoffTime()) }}</strong>
            </div>
            <div class="muted" style="text-align: center; font-size: 14px;">
              Taking this day off?
              <button type="button" style="border: 0; background: transparent; color: var(--khalty-primary); font-weight: 800;" (click)="setAllLimitsToZero()">set all limits to zero.</button>
            </div>
          </section>

          <section class="surface-card" style="display: block; padding: 16px; margin-bottom: 14px;">
            <div style="font-size: 18px; font-weight: 900; color: var(--khalty-title); margin-bottom: 14px;">Per-dish limits</div>
            <div *ngFor="let row of draftRows(); let last = last">
              <div class="meta-row" style="margin-bottom: 10px;">
                <div style="display: flex; align-items: center; gap: 12px; min-width: 0; flex: 1;">
                  <img [src]="row.imageUrl || fallbackImage" alt="" class="thumb-image--small" style="width: 46px; height: 46px; border-radius: 16px;" />
                  <div style="min-width: 0;">
                    <div style="font-size: 16px; line-height: 1.08; font-weight: 800; color: var(--khalty-title);">{{ row.name }}</div>
                    <div class="muted" style="font-size: 14px; margin-top: 4px;">{{ noteLabel(row) }}</div>
                  </div>
                </div>
                <div style="display: flex; align-items: center; gap: 10px;">
                  <button type="button" class="ghost-button" style="width: 32px; min-height: 32px; border-radius: 16px; padding: 0; font-size: 18px; font-weight: 800;" (click)="decrement(row)">-</button>
                  <strong style="font-size: 18px; color: var(--khalty-title); width: 26px; text-align: center;">{{ row.limit }}</strong>
                  <button type="button" class="primary-button" style="width: 32px; min-height: 32px; border-radius: 16px; padding: 0; font-size: 18px; font-weight: 800; box-shadow: none;" (click)="increment(row)">+</button>
                </div>
              </div>
              <div *ngIf="!last" class="divider" style="margin: 10px 0 12px;"></div>
            </div>
          </section>

          <div *ngIf="errorMessage()" class="message-banner message-banner--error" style="margin-bottom: 16px;">{{ errorMessage() }}</div>
        </ng-container>

        <div class="sticky-cta">
          <button type="button" class="primary-button" [disabled]="saving() || loading()" (click)="openSaveScopePicker()">
            {{ saving() ? 'Saving...' : 'Save capacity' }}
          </button>
        </div>
      </div>
    </ion-content>

    <ion-modal
      cssClass="khalty-sheet-modal"
      [isOpen]="saveScopeOpen()"
      [breakpoints]="sheetBreakpoints"
      [initialBreakpoint]="1"
      [handle]="true"
      handleBehavior="cycle"
      [backdropDismiss]="true"
      (didDismiss)="closeSaveScopePicker()"
    >
      <ng-template>
        <div class="sheet-shell">
          <button type="button" class="icon-button" style="width: 36px; height: 36px; border-radius: 18px;" (click)="closeSaveScopePicker()">
            <ion-icon name="close-outline"></ion-icon>
          </button>
          <section class="surface-card" style="padding: 16px; margin-top: 10px;">
            <div style="font-size: 20px; font-weight: 900; color: var(--khalty-title); margin-bottom: 8px;">Apply changes</div>
            <div class="muted" style="font-size: 14px; margin-bottom: 16px;">Choose whether these limits affect only {{ formatCompactDate(selectedDate()) }} or become the kitchen default from that date onward.</div>
            <button
              type="button"
              class="ghost-button"
              style="display: block; width: 100%; text-align: left; padding: 16px 18px; border-radius: 24px; margin-bottom: 10px;"
              (click)="chooseSaveScope('selected_day_only')"
            >
              <div style="font-size: 16px; font-weight: 800; color: var(--khalty-title); margin-bottom: 4px;">Selected day only</div>
              <div class="muted" style="font-size: 14px;">Keep other future days unchanged.</div>
            </button>
            <button
              type="button"
              class="primary-button"
              style="display: block; width: 100%; text-align: left; padding: 16px 18px; border-radius: 24px; box-shadow: none;"
              (click)="chooseSaveScope('selected_and_upcoming_days')"
            >
              <div style="font-size: 16px; font-weight: 800; color: white; margin-bottom: 4px;">Selected + upcoming days</div>
              <div style="font-size: 14px; color: rgba(255,255,255,0.78);">Save these values as the kitchen default effective on {{ formatCompactDate(selectedDate()) }}.</div>
            </button>
          </section>
        </div>
      </ng-template>
    </ion-modal>

    <ion-modal
      cssClass="khalty-sheet-modal"
      [isOpen]="dayPickerOpen()"
      [breakpoints]="sheetBreakpoints"
      [initialBreakpoint]="1"
      [handle]="true"
      handleBehavior="cycle"
      [backdropDismiss]="true"
      (didDismiss)="closeDayPicker()"
    >
      <ng-template>
        <div class="sheet-shell">
          <button type="button" class="icon-button" style="width: 36px; height: 36px; border-radius: 18px;" (click)="closeDayPicker()">
            <ion-icon name="close-outline"></ion-icon>
          </button>
          <section class="surface-card" style="padding: 16px; margin-top: 10px;">
            <div style="font-size: 20px; font-weight: 900; color: var(--khalty-title); margin-bottom: 16px;">Pick day</div>
            <ion-datetime
              class="khalty-sheet-datetime"
              presentation="date"
              [value]="dayPickerValue()"
              [min]="offsetDate(0)"
              [max]="offsetDate(29)"
              [preferWheel]="false"
              (ionChange)="onDayValueChange($event)"
            ></ion-datetime>
            <div class="grid-two" style="margin-top: 16px;">
              <button type="button" class="ghost-button" (click)="closeDayPicker()">Cancel</button>
              <button type="button" class="primary-button" (click)="applyDayPicker()">Apply</button>
            </div>
          </section>
        </div>
      </ng-template>
    </ion-modal>

    <ion-modal
      cssClass="khalty-sheet-modal"
      [isOpen]="timePickerOpen()"
      [breakpoints]="sheetBreakpoints"
      [initialBreakpoint]="1"
      [handle]="true"
      handleBehavior="cycle"
      [backdropDismiss]="true"
      (didDismiss)="closeTimePicker()"
    >
      <ng-template>
        <div class="sheet-shell">
          <button type="button" class="icon-button" style="width: 36px; height: 36px; border-radius: 18px;" (click)="closeTimePicker()">
            <ion-icon name="close-outline"></ion-icon>
          </button>
          <section class="surface-card" style="padding: 16px; margin-top: 10px;">
            <div style="font-size: 20px; font-weight: 900; color: var(--khalty-title); margin-bottom: 16px;">Order cutoff</div>
            <ion-datetime
              class="khalty-sheet-datetime"
              presentation="time"
              [value]="timePickerValue()"
              [preferWheel]="true"
              (ionChange)="onTimeValueChange($event)"
            ></ion-datetime>
            <div class="grid-two" style="margin-top: 16px;">
              <button type="button" class="ghost-button" (click)="closeTimePicker()">Cancel</button>
              <button type="button" class="primary-button" (click)="applyTimePicker()">Apply</button>
            </div>
          </section>
        </div>
      </ng-template>
    </ion-modal>
  `,
})
export class CapacityPage {
  private readonly api = inject(KhaltyApiService);
  private pendingSaveScopeResolve: ((value: 'selected_day_only' | 'selected_and_upcoming_days' | null) => void) | null = null;

  protected readonly sheetBreakpoints: [0, 1] = [0, 1];
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly days = signal<CapacityDay[]>([]);
  protected readonly selectedDate = signal(this.offsetDate(1));
  protected readonly draftRows = signal<CapacityDishLimit[]>([]);
  protected readonly draftCutoffTime = signal('23:00');
  protected readonly dirty = signal(false);
  protected readonly dayPickerOpen = signal(false);
  protected readonly dayPickerValue = signal('');
  protected readonly timePickerOpen = signal(false);
  protected readonly timePickerValue = signal('2000-01-01T23:00:00');
  protected readonly saveScopeOpen = signal(false);
  protected readonly fallbackImage = '/assets/3Y8D02V6PFNGCJDAT8JQ11F531.avif';

  constructor() {
    void this.load();
  }

  protected formatCompactDate = formatCompactDate;
  protected formatTimeLabel = formatTimeLabel;

  protected offsetDate(daysFromToday: number): string {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() + daysFromToday);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  protected isTodaySelected(): boolean {
    return this.selectedDate() === this.offsetDate(0);
  }

  protected isTomorrowSelected(): boolean {
    return this.selectedDate() === this.offsetDate(1);
  }

  protected isPickDaySelected(): boolean {
    return !this.isTodaySelected() && !this.isTomorrowSelected();
  }

  protected pickDayLabel(): string {
    return this.isPickDaySelected() ? formatCompactDate(this.selectedDate()) : 'Pick Day';
  }

  protected sectionTitle(): string {
    if (this.isTodaySelected()) {
      return 'Today limits';
    }

    if (this.isTomorrowSelected()) {
      return 'Tomorrow limits';
    }

    return `${formatCompactDate(this.selectedDate())} limits`;
  }

  protected selectedMaxPortions(): number {
    return this.draftRows().reduce((sum, row) => sum + row.limit, 0);
  }

  protected noteLabel(row: CapacityDishLimit): string {
    if (row.limit <= row.placedCount && row.placedCount > 0) {
      return `Paused after ${row.placedCount} orders`;
    }

    return `${row.placedCount} already placed`;
  }

  protected async switchToDate(nextDate: string): Promise<boolean> {
    if (nextDate === this.selectedDate()) {
      return true;
    }

    if (this.dirty()) {
      const shouldSave = typeof window === 'undefined' ? false : window.confirm('Save changes before switching days? Press Cancel to discard them.');
      if (shouldSave) {
        const applyTo = await this.requestSaveScope();
        if (!applyTo) {
          return false;
        }
        await this.commitSave(applyTo);
        if (this.dirty()) {
          return false;
        }
      } else {
        this.dirty.set(false);
      }
    }

    this.selectedDate.set(nextDate);
    this.loadDraft();
    return true;
  }

  protected openDayPicker(): void {
    this.dayPickerValue.set(this.selectedDate());
    this.dayPickerOpen.set(true);
  }

  protected closeDayPicker(): void {
    this.dayPickerOpen.set(false);
  }

  protected onDayValueChange(event: CustomEvent<{ value?: string | string[] | null }>): void {
    this.dayPickerValue.set(this.normalizePickerValue(event.detail.value, this.selectedDate()));
  }

  protected async applyDayPicker(): Promise<void> {
    const nextDate = this.normalizeDateValue(this.dayPickerValue(), this.selectedDate());
    const switched = await this.switchToDate(nextDate);
    this.dayPickerValue.set(switched ? this.selectedDate() : nextDate);
    if (switched) {
      this.closeDayPicker();
    }
  }

  protected openTimePicker(): void {
    this.timePickerValue.set(this.timeValueToIso(this.draftCutoffTime()));
    this.timePickerOpen.set(true);
  }

  protected closeTimePicker(): void {
    this.timePickerOpen.set(false);
  }

  protected onTimeValueChange(event: CustomEvent<{ value?: string | string[] | null }>): void {
    this.timePickerValue.set(this.normalizePickerValue(event.detail.value, this.timeValueToIso(this.draftCutoffTime())));
  }

  protected applyTimePicker(): void {
    this.draftCutoffTime.set(this.isoToTimeValue(this.timePickerValue(), this.draftCutoffTime()));
    this.markDirty();
    this.closeTimePicker();
  }

  protected decrement(row: CapacityDishLimit): void {
    this.updateRow(row.menuItemId, Math.max(row.placedCount, row.limit - 1));
  }

  protected increment(row: CapacityDishLimit): void {
    this.updateRow(row.menuItemId, row.limit + 1);
  }

  protected setAllLimitsToZero(): void {
    this.draftRows.update((rows) =>
      rows.map((row) => ({
        ...row,
        limit: row.placedCount > 0 ? row.placedCount : 0,
      }))
    );
    this.markDirty();
  }

  protected openSaveScopePicker(): void {
    if (this.loading() || this.saving()) {
      return;
    }

    void this.requestSaveScope().then((applyTo) => {
      if (applyTo) {
        void this.commitSave(applyTo);
      }
    });
  }

  protected closeSaveScopePicker(): void {
    this.resolveSaveScope(null);
  }

  protected chooseSaveScope(applyTo: 'selected_day_only' | 'selected_and_upcoming_days'): void {
    this.resolveSaveScope(applyTo);
  }

  protected async commitSave(applyTo: 'selected_day_only' | 'selected_and_upcoming_days'): Promise<void> {
    const selectedDay = this.selectedDay();
    if (!selectedDay) {
      return;
    }

    this.saving.set(true);
    this.errorMessage.set('');

    try {
      await this.api.updateCapacityDay(selectedDay.capacityDate, {
        isClosed: this.selectedMaxPortions() === 0,
        orderCutoffTime: this.draftCutoffTime(),
        applyTo,
        perDishLimits: this.draftRows().map((row) => ({
          menuItemId: row.menuItemId,
          limit: row.limit,
        })),
      });
      this.dirty.set(false);
      this.errorMessage.set('');
      await this.load();
    } catch (error) {
      this.errorMessage.set(this.formatCapacityError(error, applyTo));
    } finally {
      this.saving.set(false);
    }
  }

  private selectedDay(): CapacityDay | undefined {
    return this.days().find((day) => day.capacityDate === this.selectedDate());
  }

  private loadDraft(): void {
    const selectedDay = this.selectedDay();
    this.draftRows.set((selectedDay?.perDishLimits || []).map((row) => ({ ...row })));
    this.draftCutoffTime.set(selectedDay?.orderCutoffTime || '23:00');
  }

  private updateRow(menuItemId: string, limit: number): void {
    this.draftRows.update((rows) =>
      rows.map((row) => (row.menuItemId === menuItemId ? { ...row, limit, isPaused: limit <= row.placedCount } : row))
    );
    this.markDirty();
  }

  private markDirty(): void {
    this.dirty.set(true);
    this.errorMessage.set('');
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      const response = await this.api.getCapacity();
      this.days.set(response.days || []);

      if (!this.selectedDay()) {
        this.selectedDate.set(response.days?.[1]?.capacityDate || response.days?.[0]?.capacityDate || this.offsetDate(1));
      }

      this.loadDraft();
    } finally {
      this.loading.set(false);
    }
  }

  private normalizePickerValue(value: string | string[] | null | undefined, fallback: string): string {
    if (Array.isArray(value)) {
      return typeof value[0] === 'string' ? value[0] : fallback;
    }

    return typeof value === 'string' && value ? value : fallback;
  }

  private normalizeDateValue(value: string, fallback: string): string {
    return value.includes('T') ? value.slice(0, 10) : value || fallback;
  }

  private timeValueToIso(value: string): string {
    return `2000-01-01T${value}:00`;
  }

  private isoToTimeValue(value: string, fallback: string): string {
    const match = value.match(/T(\d{2}:\d{2})/);
    return match?.[1] || fallback;
  }

  private requestSaveScope(): Promise<'selected_day_only' | 'selected_and_upcoming_days' | null> {
    if (this.pendingSaveScopeResolve) {
      return Promise.resolve(null);
    }

    this.saveScopeOpen.set(true);

    return new Promise((resolve) => {
      this.pendingSaveScopeResolve = resolve;
    });
  }

  private resolveSaveScope(value: 'selected_day_only' | 'selected_and_upcoming_days' | null): void {
    const resolve = this.pendingSaveScopeResolve;
    this.pendingSaveScopeResolve = null;
    this.saveScopeOpen.set(false);
    resolve?.(value);
  }

  private formatCapacityError(
    error: unknown,
    applyTo: 'selected_day_only' | 'selected_and_upcoming_days'
  ): string {
    if (!(error instanceof ApiError)) {
      return 'Unable to save capacity.';
    }

    const details =
      error.details && typeof error.details === 'object' && !Array.isArray(error.details)
        ? (error.details as {
            capacityDate?: string;
            menuItemName?: string;
            placedCount?: number;
          })
        : null;

    if (
      error.status === 409 &&
      details?.capacityDate &&
      details?.menuItemName &&
      typeof details.placedCount === 'number'
    ) {
      const dayLabel =
        details.capacityDate === this.selectedDate()
          ? this.sectionTitle().replace(' limits', '')
          : formatCompactDate(details.capacityDate);
      const noun = details.placedCount === 1 ? 'order' : 'orders';
      if (applyTo === 'selected_and_upcoming_days') {
        return `${details.menuItemName} already has ${details.placedCount} ${noun} on ${dayLabel}. Raise its limit or save only the selected day.`;
      }

      return `${details.menuItemName} already has ${details.placedCount} ${noun} on ${dayLabel}. Raise its limit to at least ${details.placedCount}.`;
    }

    return error.message;
  }
}
