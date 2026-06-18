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
        <app-page-header title="Reset your password"></app-page-header>

        <section class="surface-card" style="padding: 16px;">
          <div style="position: relative; overflow: hidden; border-radius: 28px; margin-bottom: 18px;">
            <img [src]="assets.grillBoard" alt="" style="width: 100%; height: 180px; object-fit: cover; display: block;" />
            <div class="pill" style="position: absolute; left: 14px; bottom: 14px;">Reset token by email</div>
          </div>

          <h1 class="section-title section-title--xl" style="margin-bottom: 10px;">Request a reset.</h1>
          <p class="section-copy" style="font-size: 18px; line-height: 1.35; margin: 0 0 22px;">
            Enter your account email and we'll send a secure reset token that opens the next step.
          </p>

          <div *ngIf="successMessage()" class="message-banner" style="margin-bottom: 14px;">
            {{ successMessage() }}
          </div>

          <label class="field-label">Email</label>
          <input class="input-shell" [(ngModel)]="email" type="email" placeholder="you@example.com" />

          <section class="soft-card" style="padding: 18px; margin-top: 18px;">
            <h3 class="section-title" style="font-size: 16px; margin-bottom: 10px;">What happens next</h3>
            <p class="section-copy" style="margin: 0;">
              We'll email a one-time token. Paste it on the next screen and choose a new password without leaving the flow.
            </p>
          </section>

          <div style="height: 18px;"></div>

          <button class="primary-button" type="button" [disabled]="loading()" (click)="submit()">
            <ion-spinner *ngIf="loading()" name="crescent"></ion-spinner>
            <span>{{ loading() ? 'Sending...' : 'Send reset email' }}</span>
          </button>

          <div style="text-align: center; margin-top: 18px;">
            <a routerLink="/sign-in" class="muted">Back to sign in</a>
          </div>
        </section>
      </div>
    </ion-content>
  `,
})
export class RequestPasswordResetPage {
  private readonly api = inject(KhaltyApiService);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  readonly assets = DESIGN_ASSETS;
  readonly loading = signal(false);
  readonly successMessage = signal('');
  email = '';

  async submit(): Promise<void> {
    if (!this.email) {
      this.successMessage.set('Enter the account email first.');
      return;
    }

    this.loading.set(true);
    this.successMessage.set('');

    try {
      const code = await this.api.requestPasswordReset(this.email);
      this.session.setPendingResetCode(code);
      await this.router.navigateByUrl('/reset-password');
    } finally {
      this.loading.set(false);
    }
  }
}
