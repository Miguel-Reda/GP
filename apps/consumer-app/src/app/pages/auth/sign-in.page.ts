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
        <app-page-header title="Sign in"></app-page-header>

        <section class="surface-card" style="padding: 16px;">
          <div style="position: relative; overflow: hidden; border-radius: 28px; margin-bottom: 18px;">
            <img [src]="assets.plateHero" alt="" style="width: 100%; height: 180px; object-fit: cover; display: block;" />
            <div class="pill--ghost" style="position: absolute; top: 12px; left: 12px;">Nearby chefs</div>
            <img
              [src]="assets.plateEgg"
              alt=""
              style="position: absolute; right: 14px; top: 50%; transform: translateY(-30%); width: 90px; height: 90px; border-radius: 24px; border: 4px solid rgba(255, 255, 255, 0.95); object-fit: cover;"
            />
          </div>

          <h1 class="section-title section-title--xl" style="margin-bottom: 10px;">Welcome back</h1>
          <p class="section-copy" style="font-size: 18px; line-height: 1.35; margin: 0 0 22px;">
            Sign in to continue ordering homemade dishes from nearby chefs.
          </p>

          <div *ngIf="errorMessage()" class="message-banner message-banner--error" style="margin-bottom: 14px;">
            {{ errorMessage() }}
          </div>

          <label class="field-label">Email</label>
          <input class="input-shell" [(ngModel)]="email" type="email" placeholder="you@example.com" />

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

          <div style="display: flex; justify-content: flex-end; margin: 14px 0 18px;">
            <a routerLink="/request-password-reset" class="link-text">Forgot password?</a>
          </div>

          <button class="primary-button" type="button" [disabled]="loading()" (click)="submit()">
            <ion-spinner *ngIf="loading()" name="crescent"></ion-spinner>
            <span>{{ loading() ? 'Signing in...' : 'Sign in' }}</span>
          </button>

          <div style="text-align: center; margin-top: 18px;" class="muted">
            New to Khalty?
            <a routerLink="/sign-up" class="link-text">Create account</a>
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

  readonly assets = DESIGN_ASSETS;
  readonly loading = signal(false);
  readonly showPassword = signal(false);
  readonly errorMessage = signal('');

  email = '';
  password = '';

  togglePassword(): void {
    this.showPassword.update((value) => !value);
  }

  async submit(): Promise<void> {
    if (!this.email || !this.password) {
      this.errorMessage.set('Enter both email and password.');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    try {
      const session = await this.api.login({
        email: this.email,
        password: this.password,
      });
      this.session.setSession(session);
      await this.router.navigateByUrl('/home');
    } catch (error) {
      const message =
        error instanceof ApiError && error.status === 403
          ? 'Verify your email first, then sign in again.'
          : error instanceof Error
            ? error.message
            : 'Unable to sign in right now.';
      this.errorMessage.set(message);
    } finally {
      this.loading.set(false);
    }
  }
}
