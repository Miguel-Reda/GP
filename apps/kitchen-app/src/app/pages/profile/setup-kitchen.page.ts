import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import {
  DEFAULT_ADDRESS_COORDINATES,
  getBrowserCurrentCoordinates,
  reverseGeocodeCoordinates,
} from '../../core/address-location';
import { ApiError, KhaltyApiService } from '../../core/khalty-api.service';

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 160);
}

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell consumer-shell--tight" style="padding-top: 22px;">
        <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 18px;">
          <img src="/assets/3GPPVEPD293AZGGKDE4E663CQQ.png" alt="Khalty" style="width: 38px; height: 38px; border-radius: 19px; box-shadow: 0 10px 24px rgba(100, 15, 23, 0.14);" />
          <div>
            <div style="font-size: 14px; color: var(--khalty-title);">Kitchen setup</div>
            <div class="muted" style="font-size: 12px;">Set info and service area</div>
          </div>
        </div>

        <section class="list-card" style="display: block; padding: 16px; border-radius: 30px;">
          <h1 style="font-size: 18px; margin: 0 0 6px; color: var(--khalty-title);">Setup your kitchen</h1>
          <p class="muted" style="font-size: 13px; line-height: 1.4; margin: 0 0 12px;">Drop a pin on the map, confirm your kitchen address, and choose how far you deliver.</p>

          <div style="height: 100px; border-radius: 22px; background: linear-gradient(180deg, #f7e4de 0%, #fff9f7 100%); border: 1px solid rgba(126, 15, 29, 0.06); position: relative; overflow: hidden; margin-bottom: 12px;">
            <div style="position: absolute; inset: 0; background:
              radial-gradient(circle at 20% 28%, rgba(126,15,29,0.08) 0, rgba(126,15,29,0.08) 20%, transparent 21%),
              radial-gradient(circle at 40% 65%, rgba(126,15,29,0.06) 0, rgba(126,15,29,0.06) 20%, transparent 21%),
              radial-gradient(circle at 76% 38%, rgba(126,15,29,0.08) 0, rgba(126,15,29,0.08) 20%, transparent 21%);
            "></div>
            <div style="position: absolute; left: 0; right: 0; top: 0; bottom: 0; transform: rotate(-8deg); background:
              linear-gradient(135deg, transparent 45%, rgba(126,15,29,0.08) 45%, rgba(126,15,29,0.08) 47%, transparent 47%),
              linear-gradient(20deg, transparent 57%, rgba(126,15,29,0.06) 57%, rgba(126,15,29,0.06) 59%, transparent 59%);
            "></div>
            <div style="position: absolute; left: 16px; top: 14px; padding: 8px 12px; background: rgba(255,255,255,0.88); border-radius: 999px; box-shadow: 0 10px 20px rgba(100, 15, 23, 0.08); display: flex; align-items: center; gap: 8px;">
              <span style="width: 10px; height: 10px; border-radius: 50%; background: var(--khalty-primary); box-shadow: 0 0 0 5px rgba(126,15,29,0.08); display: inline-block;"></span>
              <span class="muted" style="font-size: 12px;">Move pin on map</span>
            </div>
            <div style="position: absolute; left: 61%; top: 38px; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center;">
              <span style="width: 16px; height: 16px; border-radius: 50%; background: var(--khalty-primary); box-shadow: 0 0 0 10px rgba(126,15,29,0.08), 0 10px 18px rgba(126,15,29,0.2); display: inline-block;"></span>
              <span style="width: 2px; height: 14px; margin-top: -6px; background: rgba(126,15,29,0.35);"></span>
            </div>
          </div>

          <button type="button" class="secondary-button" style="min-height: 34px; justify-content: flex-start; padding: 0 14px; margin-bottom: 14px;" (click)="useCurrentLocation()">
            Use current location
          </button>

          <label class="field-label">Kitchen name</label>
          <input class="input-shell" [(ngModel)]="name" placeholder="Nana's Oven" style="margin-bottom: 10px;" />

          <label class="field-label">Kitchen description</label>
          <input class="input-shell" [(ngModel)]="description" placeholder="Egyptian comfort" style="margin-bottom: 10px;" />

          <label class="field-label">Address line</label>
          <input class="input-shell" [(ngModel)]="addressLine1" placeholder="14 Street, Building 8" style="margin-bottom: 10px;" />

          <label class="field-label">Delivery radius</label>
          <input class="input-shell" [(ngModel)]="deliveryRadiusKm" placeholder="5 km" style="margin-bottom: 10px;" />

          <label class="field-label">Base Delivery Fees</label>
          <input class="input-shell" [(ngModel)]="baseDeliveryFee" placeholder="EGP 45" style="margin-bottom: 14px;" />

          <div *ngIf="errorMessage()" class="message-banner message-banner--error" style="margin-bottom: 14px;">{{ errorMessage() }}</div>
          <button type="button" class="primary-button" [disabled]="submitting()" (click)="saveKitchen()">{{ submitting() ? 'Saving...' : 'Save kitchen' }}</button>
        </section>
      </div>
    </ion-content>
  `,
})
export class SetupKitchenPage {
  private readonly api = inject(KhaltyApiService);
  private readonly router = inject(Router);

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal('');
  protected name = "Nana's Oven";
  protected description = 'Egyptian comfort';
  protected addressLine1 = '14 Street, Building 8';
  protected deliveryRadiusKm = '5';
  protected baseDeliveryFee = '45';
  protected latitude = DEFAULT_ADDRESS_COORDINATES.latitude;
  protected longitude = DEFAULT_ADDRESS_COORDINATES.longitude;

  protected async useCurrentLocation(): Promise<void> {
    try {
      const coordinates = await getBrowserCurrentCoordinates();
      this.latitude = coordinates.latitude;
      this.longitude = coordinates.longitude;

      const addressDraft = await reverseGeocodeCoordinates(coordinates);
      this.addressLine1 = addressDraft.addressLine1;
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Unable to use your current location.');
    }
  }

  protected async saveKitchen(): Promise<void> {
    this.submitting.set(true);
    this.errorMessage.set('');

    try {
      await this.api.setupKitchen({
        name: this.name.trim(),
        slug: slugify(this.name),
        description: this.description.trim(),
        addressLine1: this.addressLine1.trim(),
        latitude: this.latitude,
        longitude: this.longitude,
        deliveryRadiusKm: Number.parseFloat(this.deliveryRadiusKm) || 5,
        baseDeliveryFeeAmount: Number.parseFloat(this.baseDeliveryFee) || 45,
      });

      void this.router.navigate(['/menu-first']);
    } catch (error) {
      this.errorMessage.set(error instanceof ApiError ? error.message : 'Unable to save kitchen.');
    } finally {
      this.submitting.set(false);
    }
  }
}
