import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { DIETARY_TAGS, PREFERRED_CUISINES } from '../../core/design';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { PageHeaderComponent } from '../../shared/page-header.component';

@Component({
  standalone: true,
  imports: [CommonModule, IonicModule, PageHeaderComponent],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell consumer-shell--tight">
        <app-page-header title="Set up your feed"></app-page-header>

        <section class="surface-card" style="padding: 18px;">
          <h2 class="section-title" style="font-size: 22px; margin-bottom: 10px;">Tell us what you like</h2>
          <p class="section-copy" style="font-size: 18px; line-height: 1.35; margin: 0 0 20px;">
            Pick cuisines and dietary tags so Khalty can tune your home feed.
          </p>

          <div class="field-label" style="letter-spacing: 1px;">PREFERRED CUISINES</div>
          <div class="chip-row" style="margin-bottom: 22px;">
            <button
              *ngFor="let tag of cuisineOptions"
              type="button"
              class="pill"
              [class.is-active]="selectedCuisines().includes(tag)"
              (click)="toggleCuisine(tag)"
            >
              {{ tag }}
            </button>
          </div>

          <div class="field-label" style="letter-spacing: 1px;">DIETARY TAGS</div>
          <div class="chip-row">
            <button
              *ngFor="let tag of dietaryOptions"
              type="button"
              class="pill"
              [class.is-active]="selectedDietary().includes(tag)"
              (click)="toggleDietary(tag)"
            >
              {{ tag }}
            </button>
          </div>
        </section>

        <div *ngIf="errorMessage()" class="message-banner message-banner--error" style="margin-top: 16px;">
          {{ errorMessage() }}
        </div>

        <div class="sticky-cta">
          <button class="primary-button" type="button" [disabled]="loading()" (click)="submit()">
            <ion-spinner *ngIf="loading()" name="crescent"></ion-spinner>
            <span>{{ loading() ? 'Saving...' : 'Add an address' }}</span>
          </button>
        </div>
      </div>
    </ion-content>
  `,
})
export class SetupPage {
  private readonly api = inject(KhaltyApiService);
  private readonly router = inject(Router);

  readonly cuisineOptions = PREFERRED_CUISINES;
  readonly dietaryOptions = DIETARY_TAGS;
  readonly selectedCuisines = signal<string[]>(['Egyptian']);
  readonly selectedDietary = signal<string[]>(['Halal']);
  readonly loading = signal(false);
  readonly errorMessage = signal('');

  toggleCuisine(tag: string): void {
    this.selectedCuisines.update((value) =>
      value.includes(tag) ? value.filter((item) => item !== tag) : [...value, tag]
    );
  }

  toggleDietary(tag: string): void {
    this.selectedDietary.update((value) =>
      value.includes(tag) ? value.filter((item) => item !== tag) : [...value, tag]
    );
  }

  async submit(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set('');

    try {
      await this.api.updatePreferences({
        preferredCuisineTags: this.selectedCuisines(),
        dietaryTags: this.selectedDietary(),
      });
      await this.router.navigateByUrl('/profile/addresses/new');
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Unable to save your feed.');
    } finally {
      this.loading.set(false);
    }
  }
}
