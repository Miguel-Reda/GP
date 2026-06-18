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
        <app-page-header title="Verify Email" subtitle="Unlock your kitchen dashboard"></app-page-header>

        <section class="surface-card" style="padding: 16px;">
          <div style="position: relative; overflow: hidden; border-radius: 28px; margin-bottom: 18px;">
            <img [src]="assets.diningRoom" alt="" style="width: 100%; height: 160px; object-fit: cover; display: block;" />
            <div class="pill--ghost" style="position: absolute; left: 14px; top: 14px;">Kitchen security</div>
            <img
              [src]="assets.plateHero"
              alt=""
              style="position: absolute; right: 14px; bottom: 14px; width: 92px; height: 92px; border-radius: 24px; border: 4px solid rgba(255, 255, 255, 0.95); object-fit: cover;"
            />
          </div>

          <h1 class="section-title section-title--xl" style="margin-bottom: 10px;">Verify your kitchen account.</h1>
          <p class="section-copy" style="font-size: 18px; line-height: 1.35; margin: 0 0 22px;">
            We sent a 6-digit verification code to your email. Enter it to unlock your kitchen dashboard.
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
          <div *ngIf="errorMessage()" class="message-banner message-banner--error" style="margin-bottom: 14px;">
            {{ errorMessage() }}
          </div>

          <div class="muted" style="margin-bottom: 18px;">Haven't received it? Resend in 00:25.</div>
          <button type="button" class="primary-button" [disabled]="submitting()" (click)="submit()">
            <ion-spinner *ngIf="submitting()" name="crescent"></ion-spinner>
            <span>{{ submitting() ? 'Verifying...' : 'Verify email' }}</span>
          </button>

          <div style="text-align: center; margin-top: 18px;">
            <span class="muted">Need to change your email?</span>
            <a routerLink="/sign-up" class="link-text">Back to sign up</a>
          </div>
        </section>
      </div>
    </ion-content>
  `,
})
export class VerifyEmailPage {
  private readonly api = inject(KhaltyApiService);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  protected readonly assets = DESIGN_ASSETS;
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly prefilledCode = signal(this.session.getPendingVerificationCode());
  protected code = this.prefilledCode();

  protected paddedCodeArray(): string[] {
    return this.code
      .slice(0, 6)
      .padEnd(6, ' ')
      .split('')
      .map((character) => character.trim());
  }

  protected async submit(): Promise<void> {
    if (this.code.length !== 6) {
      this.errorMessage.set('Enter the 6-digit verification code.');
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');

    try {
      const authSession = await this.api.verifyEmail({
        code: this.code,
      });

      this.session.setSession(authSession);
      this.session.setPendingVerificationCode(null);
      await this.navigateAfterVerification();
    } catch (error) {
      this.errorMessage.set(error instanceof ApiError ? error.message : 'Unable to verify email.');
    } finally {
      this.submitting.set(false);
    }
  }

  private async navigateAfterVerification(): Promise<void> {
    try {
      await this.api.getKitchen();
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        await this.router.navigate(['/setup-kitchen']);
        return;
      }

      throw error;
    }

    try {
      const menuResult = await this.api.getMenuItems();
      const menuItems = menuResult.items || menuResult.menuItems || [];

      if (menuItems.length === 0) {
        await this.router.navigate(['/menu-first']);
        return;
      }
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 404)) {
        throw error;
      }
    }

    await this.router.navigate(['/dashboard']);
  }
}
