import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { ApiError, KhaltyApiService } from '../../core/khalty-api.service';
import { formatPhoneNumber } from '../../core/utils';
import { PageHeaderComponent } from '../../shared/page-header.component';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, IonicModule, PageHeaderComponent],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell consumer-shell--tight">
        <app-page-header
          title="Personal details"
          subtitle="Keep your chef account up to date"
          backLink="/profile"
        ></app-page-header>

        <section class="surface-card" style="padding: 18px; margin-bottom: 18px;">
          <h2 class="section-title" style="font-size: 20px; margin-bottom: 6px;">Chef info</h2>
          <p class="section-copy" style="margin: 0 0 18px;">The details Khalty uses for contact and support.</p>

          <label class="field-label" for="chef-display-name">Chef name</label>
          <input
            id="chef-display-name"
            name="displayName"
            class="input-shell"
            [(ngModel)]="displayName"
            type="text"
            autocomplete="name"
          />

          <div style="height: 14px;"></div>

          <label class="field-label" for="chef-email">Kitchen email</label>
          <input
            id="chef-email"
            name="email"
            class="input-shell"
            [(ngModel)]="email"
            type="email"
            autocomplete="email"
            readonly
          />

          <div style="height: 14px;"></div>

          <label class="field-label" for="chef-phone-number">Phone number</label>
          <input
            id="chef-phone-number"
            name="phoneNumber"
            class="input-shell"
            [(ngModel)]="phoneNumber"
            type="tel"
            autocomplete="tel"
          />
        </section>

        <section class="soft-card" style="padding: 18px; margin-bottom: auto; display: flex; gap: 14px; align-items: flex-start;">
          <div class="icon-button" style="background: rgba(127, 15, 31, 0.06); flex: 0 0 auto;">
            <ion-icon name="information-outline"></ion-icon>
          </div>
          <div>
            <div style="color: var(--khalty-title); font-size: 18px; font-weight: 800; margin-bottom: 4px;">Support note</div>
            <div class="section-copy">This number is used for order coordination, support, and urgent delivery updates.</div>
          </div>
        </section>

        <div *ngIf="errorMessage()" class="message-banner message-banner--error" style="margin-bottom: 14px;">
          {{ errorMessage() }}
        </div>
        <div class="grid-two" style="margin-top: auto; padding-top: 24px;">
          <a routerLink="/profile" class="ghost-button" style="text-align: center;">Discard</a>
          <button type="button" class="primary-button" [disabled]="saving()" (click)="save()">
            <ion-spinner *ngIf="saving()" name="crescent"></ion-spinner>
            <span>{{ saving() ? 'Saving...' : 'Save changes' }}</span>
          </button>
        </div>
      </div>
    </ion-content>
  `,
})
export class PersonalDetailsPage {
  private readonly api = inject(KhaltyApiService);
  private readonly router = inject(Router);

  protected readonly saving = signal(false);
  protected readonly errorMessage = signal('');
  protected displayName = '';
  protected email = '';
  protected phoneNumber = '';

  constructor() {
    void this.load();
  }

  protected async save(): Promise<void> {
    this.saving.set(true);
    this.errorMessage.set('');

    try {
      await this.api.updateProfile({
        displayName: this.displayName.trim(),
        phoneNumber: this.phoneNumber.trim(),
      });
      await this.router.navigateByUrl('/profile');
    } catch (error) {
      this.errorMessage.set(error instanceof ApiError ? error.message : 'Unable to save profile.');
    } finally {
      this.saving.set(false);
    }
  }

  private async load(): Promise<void> {
    const profile = await this.api.getProfile();
    this.displayName = profile.displayName;
    this.email = profile.email;
    this.phoneNumber = formatPhoneNumber(profile.phoneNumber);
  }
}
