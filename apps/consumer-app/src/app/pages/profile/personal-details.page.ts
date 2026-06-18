import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { ConsumerProfile } from '../../core/models';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { PageHeaderComponent } from '../../shared/page-header.component';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule, PageHeaderComponent],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell consumer-shell--tight">
        <app-page-header title="Personal details" subtitle="Keep your account info up to date" backLink="/profile"></app-page-header>

        <section class="surface-card" style="padding: 18px;">
          <h2 class="section-title" style="font-size: 20px; margin-bottom: 6px;">Basic Info</h2>
          <p class="section-copy" style="margin: 0 0 18px;">Tell us more about you</p>

          <label class="field-label">Full name</label>
          <input class="input-shell" [(ngModel)]="displayName" placeholder="Full name" />

          <div style="height: 14px;"></div>

          <label class="field-label">Email</label>
          <input class="input-shell" [(ngModel)]="email" type="email" placeholder="Email" />

          <div style="height: 14px;"></div>

          <label class="field-label">Phone number</label>
          <input class="input-shell" [(ngModel)]="phoneNumber" type="tel" placeholder="+20 100 123 4567" />
        </section>

        <section class="soft-card" style="padding: 18px; margin-top: 18px; display: flex; gap: 14px; align-items: flex-start;">
          <div class="icon-button" style="background: rgba(127, 15, 31, 0.06); flex: 0 0 auto;"><ion-icon name="information-outline"></ion-icon></div>
          <div>
            <div style="color: var(--khalty-title); font-size: 18px; font-weight: 800;">Delivery note</div>
            <div class="section-copy">Your phone number is used for order updates, support, and handoff coordination.</div>
          </div>
        </section>

        <div *ngIf="errorMessage()" class="message-banner message-banner--error" style="margin-top: 16px;">
          {{ errorMessage() }}
        </div>

        <div style="margin-top: auto; display: flex; gap: 12px; padding-top: 24px;">
          <button class="secondary-button" type="button" (click)="goBack()">Discard</button>
          <button class="primary-button" type="button" [disabled]="loading()" (click)="save()">
            <ion-spinner *ngIf="loading()" name="crescent"></ion-spinner>
            <span>{{ loading() ? 'Saving...' : 'Save changes' }}</span>
          </button>
        </div>
      </div>
    </ion-content>
  `,
})
export class PersonalDetailsPage {
  private readonly api = inject(KhaltyApiService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly errorMessage = signal('');

  displayName = '';
  email = '';
  phoneNumber = '';

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    const profile = await this.api.getProfile();
    this.applyProfile(profile);
  }

  applyProfile(profile: ConsumerProfile): void {
    this.displayName = profile.displayName;
    this.email = profile.email;
    this.phoneNumber = profile.phoneNumber || '';
  }

  async save(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set('');

    try {
      await this.api.updateProfile({
        displayName: this.displayName,
        email: this.email,
        phoneNumber: this.phoneNumber || undefined,
      });
      await this.router.navigateByUrl('/profile');
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Unable to save profile changes.');
    } finally {
      this.loading.set(false);
    }
  }

  goBack(): void {
    void this.router.navigateByUrl('/profile');
  }
}
