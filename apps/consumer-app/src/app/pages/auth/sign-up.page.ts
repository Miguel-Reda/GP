import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { DESIGN_ASSETS } from '../../core/design';
import { ApiError, KhaltyApiService } from '../../core/khalty-api.service';
import { SessionService } from '../../core/session.service';
import { PageHeaderComponent } from '../../shared/page-header.component';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, IonicModule, PageHeaderComponent],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell consumer-shell--tight">
        <app-page-header title="Create account"></app-page-header>

        <section class="surface-card" style="padding: 16px;">
          <div style="position: relative; overflow: hidden; border-radius: 28px; margin-bottom: 18px;">
            <img [src]="assets.kitchenLoft" alt="" style="width: 100%; height: 160px; object-fit: cover; display: block;" />
            <div class="pill" style="position: absolute; left: 14px; bottom: 14px;">Set up in under a minute</div>
            <img
              [src]="assets.plateHero"
              alt=""
              style="position: absolute; right: 14px; top: 14px; width: 74px; height: 74px; border-radius: 24px; border: 4px solid rgba(255, 255, 255, 0.95); object-fit: cover;"
            />
          </div>

          <h1 class="section-title section-title--xl" style="margin-bottom: 10px;">Start with Khalty</h1>
          <p class="section-copy" style="font-size: 18px; line-height: 1.35; margin: 0 0 22px;">
            Create your consumer account, then add your address and food preferences.
          </p>

          <div *ngIf="errorMessage()" class="message-banner message-banner--error" style="margin-bottom: 14px;">
            {{ errorMessage() }}
          </div>

          <label class="field-label">Name</label>
          <input class="input-shell" [(ngModel)]="displayName" placeholder="Your full name" />

          <div style="height: 14px;"></div>

          <label class="field-label">Email</label>
          <input class="input-shell" [(ngModel)]="email" type="email" placeholder="you@example.com" />

          <div style="height: 14px;"></div>

          <label class="field-label">Phone</label>
          <input class="input-shell" [(ngModel)]="phoneNumber" type="tel" placeholder="+20 1X XXX XXXX" />

          <div style="height: 14px;"></div>

          <label class="field-label">Password</label>
          <div style="position: relative;">
            <input
              class="input-shell"
              [(ngModel)]="password"
              [type]="showPassword() ? 'text' : 'password'"
              placeholder="••••••••"
              style="padding-right: 84px;"
            />
            <button
              type="button"
              (click)="togglePassword()"
              style="position: absolute; right: 18px; top: 50%; transform: translateY(-50%); border: 0; background: transparent; color: var(--khalty-muted); font-weight: 700;"
            >
              {{ showPassword() ? 'Hide' : 'Show' }}
            </button>
          </div>

          <div style="height: 22px;"></div>

          <button class="primary-button" type="button" [disabled]="loading()" (click)="submit()">
            <ion-spinner *ngIf="loading()" name="crescent"></ion-spinner>
            <span>{{ loading() ? 'Creating account...' : 'Create account' }}</span>
          </button>

          <div style="text-align: center; margin-top: 18px;" class="muted">
            Already have an account?
            <a routerLink="/sign-in" class="link-text">Sign in</a>
          </div>
        </section>
      </div>
    </ion-content>
  `,
})
export class SignUpPage {
  private readonly api = inject(KhaltyApiService);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  readonly assets = DESIGN_ASSETS;
  readonly loading = signal(false);
  readonly showPassword = signal(false);
  readonly errorMessage = signal('');

  displayName = '';
  email = '';
  phoneNumber = '';
  password = '';

  togglePassword(): void {
    this.showPassword.update((value) => !value);
  }

  async submit(): Promise<void> {
    if (!this.displayName || !this.email || !this.password) {
      this.errorMessage.set('Name, email, and password are required.');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    try {
      const response = await this.api.signup({
        displayName: this.displayName,
        email: this.email,
        phoneNumber: this.phoneNumber || undefined,
        password: this.password,
      });
      this.session.setSession(response.session);
      this.session.setPendingVerificationCode(response.verificationCode);
      await this.router.navigateByUrl('/verify-email');
    } catch (error) {
      this.errorMessage.set(error instanceof ApiError ? error.message : 'Unable to create your account.');
    } finally {
      this.loading.set(false);
    }
  }
}
