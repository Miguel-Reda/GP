import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { DESIGN_ASSETS } from '../../core/design';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { SessionService } from '../../core/session.service';
import { PageHeaderComponent } from '../../shared/page-header.component';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, IonicModule, PageHeaderComponent],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell consumer-shell--tight">
        <app-page-header title="Verify Email"></app-page-header>

        <section class="surface-card" style="padding: 16px;">
          <div style="position: relative; overflow: hidden; border-radius: 28px; margin-bottom: 18px;">
            <img [src]="assets.kitchenLoft" alt="" style="width: 100%; height: 160px; object-fit: cover; display: block;" />
            <div class="pill--ghost" style="position: absolute; left: 14px; top: 14px;">Trust &amp; safety</div>
            <img
              [src]="assets.plateHero"
              alt=""
              style="position: absolute; right: 14px; bottom: 14px; width: 92px; height: 92px; border-radius: 24px; border: 4px solid rgba(255, 255, 255, 0.95); object-fit: cover;"
            />
          </div>

          <h1 class="section-title section-title--xl" style="margin-bottom: 10px;">Enter the code.</h1>
          <p class="section-copy" style="font-size: 18px; line-height: 1.35; margin: 0 0 22px;">
            We sent a 6-digit verification code to your email. Enter it below to continue setting up your Khalty account.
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

          <div *ngIf="errorMessage()" class="message-banner message-banner--error" style="margin-bottom: 14px;">
            {{ errorMessage() }}
          </div>

          <div class="muted" style="margin-bottom: 18px;">Haven't received it? Resend in 00:25.</div>

          <button class="primary-button" type="button" [disabled]="loading()" (click)="submit()">
            <ion-spinner *ngIf="loading()" name="crescent"></ion-spinner>
            <span>{{ loading() ? 'Verifying...' : 'Verify email' }}</span>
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

  readonly assets = DESIGN_ASSETS;
  readonly loading = signal(false);
  readonly errorMessage = signal('');
  token = this.session.getPendingVerificationCode();

  paddedTokenArray(): string[] {
    return this.token
      .slice(0, 6)
      .padEnd(6, ' ')
      .split('')
      .map((character) => character.trim());
  }

  async submit(): Promise<void> {
    if (this.token.length !== 6) {
      this.errorMessage.set('Enter the 6-digit verification code.');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    try {
      const session = await this.api.verifyEmail(this.token);
      this.session.setSession(session);
      this.session.setPendingVerificationCode(null);
      await this.router.navigateByUrl('/setup');
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Verification failed.');
    } finally {
      this.loading.set(false);
    }
  }
}
