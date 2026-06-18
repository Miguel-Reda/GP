import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { DESIGN_ASSETS } from '../../core/design';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { SessionService } from '../../core/session.service';
import { PageHeaderComponent } from '../../shared/page-header.component';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule, PageHeaderComponent],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell consumer-shell--tight">
        <app-page-header title="Choose a new password"></app-page-header>

        <section class="surface-card" style="padding: 16px;">
          <div style="position: relative; overflow: hidden; border-radius: 28px; margin-bottom: 18px;">
            <img [src]="assets.kitchenLoft" alt="" style="width: 100%; height: 160px; object-fit: cover; display: block;" />
            <div class="pill--ghost" style="position: absolute; right: 14px; top: 14px;">Trust &amp; safety</div>
          </div>

          <h1 class="section-title section-title--xl" style="margin-bottom: 10px;">Reset your password.</h1>
          <p class="section-copy" style="font-size: 18px; line-height: 1.35; margin: 0 0 22px;">
            Enter the 6-digit code from your email, then set a new password to get back into your account.
          </p>

          <input
            class="input-shell"
            [(ngModel)]="token"
            type="text"
            inputmode="numeric"
            maxlength="6"
            placeholder="123456"
            style="margin-bottom: 14px; text-align: center; letter-spacing: 8px; font-size: 22px; font-weight: 800;"
          />

          <div class="code-grid" style="margin-bottom: 14px;">
            <div *ngFor="let digit of paddedTokenArray()" class="code-slot">{{ digit || '–' }}</div>
          </div>

          <label class="field-label">New password</label>
          <input class="input-shell" [(ngModel)]="password" type="password" placeholder="••••••••" />

          <div style="height: 14px;"></div>

          <label class="field-label">Confirm password</label>
          <input class="input-shell" [(ngModel)]="confirmPassword" type="password" placeholder="••••••••" />

          <div *ngIf="errorMessage()" class="message-banner message-banner--error" style="margin-top: 14px;">
            {{ errorMessage() }}
          </div>

          <div style="height: 18px;"></div>

          <button class="primary-button" type="button" [disabled]="loading()" (click)="submit()">
            <ion-spinner *ngIf="loading()" name="crescent"></ion-spinner>
            <span>{{ loading() ? 'Updating...' : 'Update password' }}</span>
          </button>
        </section>
      </div>
    </ion-content>
  `,
})
export class ResetPasswordPage {
  private readonly api = inject(KhaltyApiService);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  readonly assets = DESIGN_ASSETS;
  readonly loading = signal(false);
  readonly errorMessage = signal('');

  token = this.session.getPendingResetCode();
  password = '';
  confirmPassword = '';

  paddedTokenArray(): string[] {
    return this.token
      .slice(0, 6)
      .padEnd(6, ' ')
      .split('')
      .map((character) => character.trim());
  }

  async submit(): Promise<void> {
    if (this.token.length !== 6) {
      this.errorMessage.set('Enter the 6-digit reset code.');
      return;
    }

    if (!this.password || this.password !== this.confirmPassword) {
      this.errorMessage.set('Passwords must match.');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    try {
      const session = await this.api.resetPassword({
        token: this.token,
        password: this.password,
      });
      this.session.setSession(session);
      this.session.setPendingResetCode(null);
      await this.router.navigateByUrl('/home');
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Unable to update the password.');
    } finally {
      this.loading.set(false);
    }
  }
}
