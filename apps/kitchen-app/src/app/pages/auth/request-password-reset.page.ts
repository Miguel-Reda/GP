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
        <app-page-header title="Reset your password" subtitle="Get a secure kitchen reset code"></app-page-header>

        <section class="surface-card" style="padding: 16px;">
          <div style="position: relative; overflow: hidden; border-radius: 28px; margin-bottom: 18px;">
            <img [src]="assets.ribBoard" alt="" style="width: 100%; height: 180px; object-fit: cover; display: block;" />
            <div class="pill" style="position: absolute; left: 14px; bottom: 14px;">Reset code by email</div>
          </div>

          <h1 class="section-title section-title--xl" style="margin-bottom: 10px;">Request a reset.</h1>
          <p class="section-copy" style="font-size: 18px; line-height: 1.35; margin: 0 0 22px;">
            Enter your kitchen account email and we'll send a secure reset code for the next step.
          </p>

          <label class="field-label">Email</label>
          <input class="input-shell" [(ngModel)]="email" type="email" placeholder="you@example.com" />

          <section class="soft-card" style="padding: 18px; margin-top: 18px;">
            <h3 class="section-title" style="font-size: 16px; margin-bottom: 10px;">What happens next</h3>
            <p class="section-copy" style="margin: 0;">
              We'll email a one-time code. Paste it on the next screen and set a new password without leaving the flow.
            </p>
          </section>

          <div style="height: 18px;"></div>

          <div *ngIf="errorMessage()" class="message-banner message-banner--error" style="margin-bottom: 14px;">
            {{ errorMessage() }}
          </div>

          <button type="button" class="primary-button" [disabled]="submitting()" (click)="submit()">
            <ion-spinner *ngIf="submitting()" name="crescent"></ion-spinner>
            <span>{{ submitting() ? 'Sending...' : 'Send reset email' }}</span>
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

  protected readonly assets = DESIGN_ASSETS;
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal('');
  protected email = '';

  protected async submit(): Promise<void> {
    if (!this.email.trim()) {
      this.errorMessage.set('Enter the account email first.');
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');

    try {
      const result = await this.api.requestPasswordReset({
        email: this.email.trim(),
      });

      this.session.setPendingResetCode(result.resetCode);
      void this.router.navigate(['/reset-password']);
    } catch (error) {
      this.errorMessage.set(error instanceof ApiError ? error.message : 'Unable to request reset.');
    } finally {
      this.submitting.set(false);
    }
  }
}
