import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { DESIGN_ASSETS } from '../../core/design';
import { ApiError, KhaltyApiService } from '../../core/khalty-api.service';
import { SessionService } from '../../core/session.service';
import { PageHeaderComponent } from '../../shared/page-header.component';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule, PageHeaderComponent],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell consumer-shell--tight">
        <app-page-header title="Choose a new password" subtitle="Secure your kitchen account"></app-page-header>

        <section class="surface-card" style="padding: 16px;">
          <div style="position: relative; overflow: hidden; border-radius: 28px; margin-bottom: 18px;">
            <img [src]="assets.diningRoom" alt="" style="width: 100%; height: 154px; object-fit: cover; display: block;" />
            <div class="pill--ghost" style="position: absolute; right: 14px; top: 14px;">Kitchen security</div>
          </div>

          <h1 class="section-title section-title--xl" style="margin-bottom: 10px;">Reset your password.</h1>
          <p class="section-copy" style="font-size: 18px; line-height: 1.35; margin: 0 0 22px;">
            Enter the 6-digit code from your email, then set a new password for your kitchen account.
          </p>

          <input
            class="input-shell"
            [(ngModel)]="code"
            type="text"
            inputmode="numeric"
            maxlength="6"
            placeholder="123456"
            style="margin-bottom: 14px; text-align: center; letter-spacing: 8px; font-size: 22px; font-weight: 800;"
          />

          <div class="code-grid" style="margin-bottom: 14px;">
            <div *ngFor="let digit of paddedCodeArray()" class="code-slot">{{ digit || '–' }}</div>
          </div>

          <div *ngIf="prefilledCode()" class="message-banner" style="margin-bottom: 14px;">
            Use code {{ prefilledCode() }} in dev mode.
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

          <button type="button" class="primary-button" [disabled]="submitting()" (click)="submit()">
            <ion-spinner *ngIf="submitting()" name="crescent"></ion-spinner>
            <span>{{ submitting() ? 'Updating...' : 'Update password' }}</span>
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

  protected readonly assets = DESIGN_ASSETS;
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly prefilledCode = signal(this.session.getPendingResetCode());
  protected code = this.prefilledCode();
  protected password = '';
  protected confirmPassword = '';

  protected paddedCodeArray(): string[] {
    return this.code
      .slice(0, 6)
      .padEnd(6, ' ')
      .split('')
      .map((character) => character.trim());
  }

  protected async submit(): Promise<void> {
    if (this.code.length !== 6) {
      this.errorMessage.set('Enter the 6-digit reset code.');
      return;
    }

    if (this.password !== this.confirmPassword) {
      this.errorMessage.set('Passwords do not match.');
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');

    try {
      const authSession = await this.api.resetPassword({
        code: this.code,
        password: this.password,
      });

      this.session.setSession(authSession);
      this.session.setPendingResetCode(null);
      void this.router.navigate(['/dashboard']);
    } catch (error) {
      this.errorMessage.set(error instanceof ApiError ? error.message : 'Unable to reset password.');
    } finally {
      this.submitting.set(false);
    }
  }
}
