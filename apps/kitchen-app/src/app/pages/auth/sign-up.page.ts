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
        <app-page-header title="Create chef account" subtitle="Set up your kitchen profile"></app-page-header>

        <section class="surface-card" style="padding: 16px;">
          <div style="position: relative; overflow: hidden; border-radius: 28px; margin-bottom: 18px;">
            <img [src]="assets.diningRoom" alt="" style="width: 100%; height: 154px; object-fit: cover; display: block;" />
            <div class="pill" style="position: absolute; left: 14px; bottom: 14px;">Go live in under a minute</div>
            <img
              [src]="assets.plateHero"
              alt=""
              style="position: absolute; right: 14px; top: 14px; width: 74px; height: 74px; border-radius: 24px; border: 4px solid rgba(255, 255, 255, 0.95); object-fit: cover;"
            />
          </div>

          <h1 class="section-title section-title--xl" style="margin-bottom: 10px;">Start your kitchen with Khalty</h1>
          <p class="section-copy" style="font-size: 18px; line-height: 1.35; margin: 0 0 22px;">
            Create your chef account, then add your kitchen, service area, and menu.
          </p>

          <div *ngIf="errorMessage()" class="message-banner message-banner--error" style="margin-bottom: 14px;">
            {{ errorMessage() }}
          </div>

          <form (ngSubmit)="submit()">
            <label class="field-label" for="sign-up-display-name">Chef name</label>
            <input id="sign-up-display-name" name="displayName" class="input-shell" [(ngModel)]="displayName" type="text" autocomplete="name" placeholder="Your full name" />

            <div style="height: 14px;"></div>

            <label class="field-label" for="sign-up-email">Email</label>
            <input id="sign-up-email" name="email" class="input-shell" [(ngModel)]="email" type="email" autocomplete="email" placeholder="you@example.com" />

            <div style="height: 14px;"></div>

            <label class="field-label" for="sign-up-phone">Phone</label>
            <input id="sign-up-phone" name="phoneNumber" class="input-shell" [(ngModel)]="phoneNumber" type="tel" autocomplete="tel" placeholder="+20 1X XXX XXXX" />

            <div style="height: 14px;"></div>

            <label class="field-label" for="sign-up-password">Password</label>
            <div style="position: relative;">
              <input
                id="sign-up-password"
                name="password"
                class="input-shell"
                [(ngModel)]="password"
                [type]="showPassword() ? 'text' : 'password'"
                autocomplete="new-password"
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

            <button type="submit" class="primary-button" [disabled]="submitting()">
              <ion-spinner *ngIf="submitting()" name="crescent"></ion-spinner>
              <span>{{ submitting() ? 'Creating...' : 'Create chef account' }}</span>
            </button>
          </form>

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

  protected readonly assets = DESIGN_ASSETS;
  protected readonly showPassword = signal(false);
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal('');
  protected displayName = '';
  protected email = '';
  protected phoneNumber = '';
  protected password = '';

  protected togglePassword(): void {
    this.showPassword.update((value) => !value);
  }

  protected async submit(): Promise<void> {
    this.submitting.set(true);
    this.errorMessage.set('');

    try {
      const result = await this.api.signup({
        displayName: this.displayName.trim(),
        email: this.email.trim(),
        phoneNumber: this.phoneNumber.trim() || undefined,
        password: this.password,
      });

      this.session.setSession(result.session);
      this.session.setPendingVerificationCode(result.verificationCode);
      void this.router.navigate(['/verify-email']);
    } catch (error) {
      this.errorMessage.set(error instanceof ApiError ? error.message : 'Unable to create account.');
    } finally {
      this.submitting.set(false);
    }
  }
}
