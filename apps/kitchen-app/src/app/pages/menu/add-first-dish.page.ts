import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';

@Component({
  standalone: true,
  imports: [CommonModule, RouterLink, IonicModule],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell consumer-shell--tight" style="padding-top: 22px;">
        <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 18px;">
          <img src="/assets/3GPPVEPD293AZGGKDE4E663CQQ.png" alt="Khalty" style="width: 38px; height: 38px; border-radius: 19px; box-shadow: 0 10px 24px rgba(100, 15, 23, 0.14);" />
          <div>
            <div style="font-size: 14px; color: var(--khalty-title);">Menu step</div>
            <div class="muted" style="font-size: 12px;">Add your first dish to the menu</div>
          </div>
        </div>

        <section class="list-card" style="display: block; padding: 16px; border-radius: 30px;">
          <h1 style="font-size: 18px; margin: 0 0 6px; color: var(--khalty-title);">Add a menu item</h1>
          <p class="muted" style="font-size: 13px; line-height: 1.4; margin: 0 0 14px;">Upload a dish photo, then fill in the details customers should see.</p>

          <div style="height: 196px; border-radius: 24px; background: linear-gradient(180deg, #f8e5de 0%, #fff9f7 100%); border: 1px solid rgba(126, 15, 29, 0.06); display: flex; align-items: center; justify-content: center; margin-bottom: 14px;">
            <div style="background: rgba(255,255,255,0.92); border-radius: 999px; padding: 10px 14px; box-shadow: 0 10px 20px rgba(100, 15, 23, 0.1); display: flex; align-items: center; gap: 8px;">
              <span style="width: 10px; height: 10px; border-radius: 50%; background: var(--khalty-primary); box-shadow: 0 0 0 5px rgba(126,15,29,0.08); display: inline-block;"></span>
              <span class="muted" style="font-size: 12px;">Dish photo<br />Click to update</span>
            </div>
          </div>

          <label class="field-label">Dish name</label>
          <input class="input-shell" value="Mixed grill tray" readonly style="margin-bottom: 10px;" />

          <label class="field-label">Categories</label>
          <div class="chip-row" style="margin-bottom: 12px;">
            <span class="pill is-active">Trays</span>
            <span class="pill is-active">Chicken</span>
            <span class="pill">Dessert</span>
            <span class="pill">Grills</span>
          </div>

          <label class="field-label">Price</label>
          <input class="input-shell" value="EGP 220" readonly style="margin-bottom: 18px;" />

          <a routerLink="/menu/new" class="primary-button" style="text-align: center; margin-bottom: 12px;">Save item</a>
          <a routerLink="/dashboard" class="muted" style="display: block; text-align: center;">Not Ready? <span class="link-text">Do it later</span></a>
        </section>
      </div>
    </ion-content>
  `,
})
export class AddFirstDishPage {}
