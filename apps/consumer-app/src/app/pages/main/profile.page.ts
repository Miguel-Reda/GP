import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { ConsumerProfile } from '../../core/models';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { SessionService } from '../../core/session.service';
import { PageHeaderComponent } from '../../shared/page-header.component';
import { PageSectionComponent } from '../../shared/page-section.component';
import { ProfileLinkItemComponent } from '../../shared/profile-link-item.component';

@Component({
  standalone: true,
  imports: [CommonModule, IonicModule, PageHeaderComponent, PageSectionComponent, ProfileLinkItemComponent],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell">
        <app-page-header title="Profile" subtitle="Your Khalty home base"></app-page-header>

        <section class="hero-banner" style="padding: 20px; margin-bottom: 18px; position: relative;">
          <div style="display: flex; align-items: center; gap: 14px;">
            <div style="width: 66px; height: 66px; border-radius: 33px; background: rgba(255,255,255,0.18); display: inline-flex; align-items: center; justify-content: center; border: 2px solid rgba(255,255,255,0.24);">
              <span class="brand-mark__avatar" style="width: 50px; height: 50px; border-radius: 25px; font-size: 20px;">K</span>
            </div>
            <div class="section-title" style="color: white; font-size: 26px; line-height: 1.05;">Ahlan,<br />{{ firstName() }}</div>
          </div>
          <div style="position: absolute; right: 18px; top: 18px; width: 76px; height: 76px; border-radius: 38px; background: rgba(255,255,255,0.1);"></div>
        </section>

        <div class="muted" style="font-size: 13px; letter-spacing: 1px; margin-bottom: 8px;">ACCOUNT</div>
        <app-page-section [compact]="true" style="margin-bottom: 20px;">
          <app-profile-link-item
            link="/profile/addresses"
            icon="location-outline"
            title="Saved addresses"
            subtitle="Home and other delivery addresses."
          ></app-profile-link-item>
          <div class="divider"></div>
          <app-profile-link-item
            link="/profile/personal-details"
            icon="person-outline"
            title="Personal details"
            subtitle="Email, phone, and more."
          ></app-profile-link-item>
        </app-page-section>

        <div class="muted" style="font-size: 13px; letter-spacing: 1px; margin-bottom: 8px;">ACCOUNT EXIT</div>
        <app-page-section appearance="soft">
          <div class="meta-row">
            <div>
              <div style="color: var(--khalty-title); font-size: 20px; font-weight: 800;">Log out</div>
              <div class="muted">Leave this device without losing saved places.</div>
            </div>
            <button class="secondary-button" type="button" style="width: auto; min-width: 112px;" (click)="logout()">Sign out</button>
          </div>
        </app-page-section>
      </div>
    </ion-content>
  `,
})
export class ProfilePage {
  private readonly api = inject(KhaltyApiService);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  readonly profile = signal<ConsumerProfile | null>(null);

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    this.profile.set(await this.api.getProfile());
  }

  firstName(): string {
    return (this.profile()?.displayName || this.session.user()?.displayName || 'Halim').split(' ')[0];
  }

  async logout(): Promise<void> {
    await this.api.logout();
    this.session.clearSession();
    await this.router.navigateByUrl('/sign-in');
  }
}
