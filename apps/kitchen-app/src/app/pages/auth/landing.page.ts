import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { DESIGN_ASSETS } from '../../core/design';
import { PageHeaderComponent } from '../../shared/page-header.component';

@Component({
  standalone: true,
  imports: [CommonModule, RouterLink, IonicModule, PageHeaderComponent],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell consumer-shell--tight">
        <app-page-header title="Khalty" subtitle="Kitchen operations, next day"></app-page-header>

        <section class="surface-card" style="padding: 14px; margin-bottom: 22px; position: relative;">
          <div style="position: relative; overflow: hidden; border-radius: 30px;">
            <img [src]="assets.diningRoom" alt="" style="width: 100%; height: 230px; object-fit: cover; display: block;" />
            <div class="pill--ghost" style="position: absolute; top: 12px; left: 12px;">Tomorrow-ready operations</div>
            <div
              class="surface-card"
              style="position: absolute; right: 14px; bottom: 16px; padding: 12px; max-width: 178px; display: flex; gap: 12px; align-items: center;"
            >
              <img [src]="assets.plateHero" alt="" style="width: 44px; height: 44px; border-radius: 20px; object-fit: cover;" />
              <div>
                <div style="color: var(--khalty-title); font-weight: 700; line-height: 1.1;">Daily prep in one flow</div>
                <div class="muted" style="font-size: 13px; line-height: 1.25;">Menus, delivery, and capacity</div>
              </div>
            </div>
          </div>
        </section>

        <h1 class="section-title section-title--xl" style="max-width: 320px; margin-bottom: 12px;">
          Your kitchen, ready for tomorrow.
        </h1>
        <p class="section-copy" style="font-size: 18px; line-height: 1.35; margin: 0 0 22px;">
          Manage prep, capacity, routes, and revenue from one calm dashboard built to match the consumer experience.
        </p>

        <div class="grid-two" style="grid-template-columns: repeat(3, minmax(0, 1fr)); margin-bottom: 32px;">
          <img [src]="assets.plateHero" alt="" style="width: 100%; height: 94px; border-radius: 24px; object-fit: cover;" />
          <img [src]="assets.plateEgg" alt="" style="width: 100%; height: 94px; border-radius: 24px; object-fit: cover;" />
          <img [src]="assets.steakBoard" alt="" style="width: 100%; height: 94px; border-radius: 24px; object-fit: cover;" />
        </div>

        <div style="margin-top: auto; display: flex; flex-direction: column; gap: 14px;">
          <a routerLink="/sign-up" class="primary-button">Create chef account</a>
          <a routerLink="/sign-in" class="secondary-button">Sign in</a>
        </div>
      </div>
    </ion-content>
  `,
})
export class LandingPage {
  protected readonly assets = DESIGN_ASSETS;
}
