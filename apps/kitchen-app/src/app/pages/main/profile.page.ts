import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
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

        <section class="hero-banner" style="margin-bottom: 18px;">
          <div class="hero-banner__inner" style="align-items: center;">
            <img src="/assets/3GPPVEPD293AZGGKDE4E663CQQ.png" alt="" style="width: 54px; height: 54px; border-radius: 27px; border: 4px solid rgba(255,255,255,0.65);" />
            <div>
              <div style="font-size: 16px; color: rgba(255,255,255,0.92);">Ahlan,</div>
              <div style="font-size: 28px; line-height: 1; font-weight: 300; color: white;">Chef {{ displayName }}</div>
            </div>
          </div>
        </section>

        <div class="muted" style="font-size: 13px; letter-spacing: 1px; margin-bottom: 8px;">ACCOUNT</div>
        <app-page-section [compact]="true" style="margin-bottom: 16px;">
          <app-profile-link-item
            link="/profile/personal-details"
            icon="profile"
            title="Personal details"
            subtitle="Email, phone, and more."
          ></app-profile-link-item>
          <div class="divider"></div>
          <app-profile-link-item
            link="/profile/kitchen-details"
            icon="pin"
            title="Kitchen details"
            subtitle="Address, radius, and delivery fees."
          ></app-profile-link-item>
          <div class="divider"></div>
          <app-profile-link-item
            link="/menu"
            icon="orders"
            title="Menu management"
            subtitle="Add, remove, or pause dishes."
          ></app-profile-link-item>
          <div class="divider"></div>
          <app-profile-link-item
            link="/capacity"
            icon="pin"
            title="Capacity management"
            subtitle="Set daily cooking limits."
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
  private readonly session = inject(SessionService);
  private readonly api = inject(KhaltyApiService);
  private readonly router = inject(Router);

  protected get displayName(): string {
    return (this.session.user()?.displayName || 'Halim').replace(/^Chef\s+/i, '');
  }

  protected async logout(): Promise<void> {
    await this.api.logout();
    this.session.clearSession();
    void this.router.navigate(['/landing']);
  }
}
