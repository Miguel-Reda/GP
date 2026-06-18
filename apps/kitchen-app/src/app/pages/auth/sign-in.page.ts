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
        <app-page-header title="Sign in" subtitle="Kitchen dashboard access"></app-page-header>

        <section class="surface-card" style="padding: 16px;">
          <div style="position: relative; overflow: hidden; border-radius: 28px; margin-bottom: 18px;">
            <img [src]="assets.steakBoard" alt="" style="width: 100%; height: 180px; object-fit: cover; display: block;" />
            <div class="pill--ghost" style="position: absolute; top: 12px; left: 12px;">Kitchen access</div>
            <img
              [src]="assets.plateEgg"
              alt=""
              style="position: absolute; right: 14px; bottom: 14px; width: 90px; height: 90px; border-radius: 24px; border: 4px solid rgba(255, 255, 255, 0.95); object-fit: cover;"
            />
          </div>

          <h1 class="section-title section-title--xl" style="margin-bottom: 10px;">Welcome back</h1>
          <p class="section-copy" style="font-size: 18px; line-height: 1.35; margin: 0 0 22px;">
            Sign in to manage orders, menu, capacity, and delivery plans for your kitchen.
          </p>

          <div *ngIf="errorMessage()" class="message-banner message-banner--error" style="margin-bottom: 14px;">
            {{ errorMessage() }}
          </div>

          <form (ngSubmit)="submit()">
            <label class="field-label" for="sign-in-email">Email</label>
            <input
              id="sign-in-email"
              name="email"
              class="input-shell"
              [(ngModel)]="email"
              type="email"
              autocomplete="email"
              placeholder="you@example.com"
            />

            <div style="height: 14px;"></div>

            <label class="field-label" for="sign-in-password">Password</label>
            <div style="position: relative;">
              <input
                id="sign-in-password"
                name="password"
                class="input-shell"
                [(ngModel)]="password"
                [type]="showPassword() ? 'text' : 'password'"
                autocomplete="current-password"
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

            <div style="height: 18px;"></div>

            <a routerLink="/request-password-reset" class="link-text" style="display: block; text-align: right; margin-bottom: 18px;">Forgot password?</a>
            <button type="submit" class="primary-button" [disabled]="submitting()">
              <ion-spinner *ngIf="submitting()" name="crescent"></ion-spinner>
              <span>{{ submitting() ? 'Signing in...' : 'Sign in' }}</span>
            </button>
          </form>

          <div style="text-align: center; margin-top: 18px;" class="muted">
            New to Khalty?
            <a routerLink="/sign-up" class="link-text">Create chef account</a>
          </div>
        </section>
      </div>
    </ion-content>
  `,
})
export class SignInPage {
  private readonly api = inject(KhaltyApiService);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  protected readonly assets = DESIGN_ASSETS;
  protected readonly showPassword = signal(false);
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal('');
  protected email = '';
  protected password = '';

  protected togglePassword(): void {
    this.showPassword.update((value) => !value);
  }

  protected async submit(): Promise<void> {
    this.submitting.set(true);
    this.errorMessage.set('');

    try {
      const authSession = await this.api.login({
        email: this.email.trim(),
        password: this.password,
      });

      this.session.setSession(authSession);
      if (!authSession.user.emailVerifiedAt) {
        void this.router.navigate(['/verify-email']);
        return;
      }

      void this.router.navigate(['/dashboard']);
    } catch (error) {
      this.errorMessage.set(error instanceof ApiError ? error.message : 'Unable to sign in.');
    } finally {
      this.submitting.set(false);
    }
  }
}
