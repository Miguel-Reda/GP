import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, DestroyRef, ElementRef, NgZone, ViewChild, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import {
  DEFAULT_ADDRESS_COORDINATES,
  buildAddressMapPinHtml,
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
  imports: [CommonModule, FormsModule, RouterLink, IonicModule],
  styles: [`
    .kitchen-map {
      height: 132px;
      border-radius: 22px;
      overflow: hidden;
      position: relative;
      background: linear-gradient(180deg, rgba(255, 244, 240, 0.9), rgba(248, 228, 221, 0.95));
    }
  `],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell consumer-shell--tight">
        <div class="meta-row" style="margin-bottom: 18px;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <a routerLink="/profile" class="icon-button" aria-label="Go back">
              <ion-icon name="chevron-back-outline"></ion-icon>
            </a>
            <div>
              <div style="font-size: 18px; color: var(--khalty-title);">Kitchen details</div>
              <div class="muted" style="font-size: 14px;">Update customer-facing kitchen info</div>
            </div>
          </div>
        </div>

        <section class="surface-card" style="display: block; padding: 16px 18px;">
          <div style="font-size: 18px; margin-bottom: 6px; color: var(--khalty-title);">Kitchen info</div>
          <div class="muted" style="font-size: 14px; margin-bottom: 14px;">Keep this information accurate so discovery, menu pages, and routing stay consistent.</div>

          <div class="soft-card" style="padding: 12px; margin-bottom: 12px;">
            <div #mapHost class="kitchen-map"></div>
          </div>

          <button type="button" class="secondary-button" style="width: auto; min-height: 34px; justify-content: flex-start; padding: 0 14px; margin-bottom: 14px; border-radius: 17px;" (click)="useCurrentLocation()">
            <ion-icon name="locate-outline"></ion-icon>
            Use current location
          </button>

          <label class="field-label" for="kitchen-name">Kitchen name</label>
          <input
            id="kitchen-name"
            name="name"
            class="input-shell"
            [(ngModel)]="name"
            type="text"
            autocomplete="organization"
            style="margin-bottom: 10px;"
          />
          <label class="field-label" for="kitchen-description">Kitchen description</label>
          <input
            id="kitchen-description"
            name="description"
            class="input-shell"
            [(ngModel)]="description"
            type="text"
            autocomplete="off"
            style="margin-bottom: 10px;"
          />
          <label class="field-label" for="kitchen-address-line-1">Address line</label>
          <input
            id="kitchen-address-line-1"
            name="addressLine1"
            class="input-shell"
            [(ngModel)]="addressLine1"
            type="text"
            autocomplete="street-address"
            style="margin-bottom: 10px;"
          />
          <label class="field-label" for="kitchen-delivery-radius">Delivery radius</label>
          <input
            id="kitchen-delivery-radius"
            name="deliveryRadiusKm"
            class="input-shell"
            [(ngModel)]="deliveryRadiusKm"
            type="text"
            inputmode="decimal"
            autocomplete="off"
            style="margin-bottom: 10px;"
          />
          <label class="field-label" for="kitchen-base-delivery-fee">Base Delivery Fees</label>
          <input
            id="kitchen-base-delivery-fee"
            name="baseDeliveryFee"
            class="input-shell"
            [(ngModel)]="baseDeliveryFee"
            type="text"
            inputmode="decimal"
            autocomplete="off"
            style="margin-bottom: 14px;"
          />
        </section>

        <div *ngIf="errorMessage()" class="message-banner message-banner--error" style="margin: 14px 0;">{{ errorMessage() }}</div>
        <div class="grid-two" style="margin-top: auto; padding-top: 24px;">
          <a routerLink="/profile" class="ghost-button" style="text-align: center;">Discard</a>
          <button type="button" class="primary-button" [disabled]="saving()" (click)="save()">{{ saving() ? 'Saving...' : 'Save changes' }}</button>
        </div>
      </div>
    </ion-content>
  `,
})
export class KitchenDetailsPage implements AfterViewInit {
  private readonly api = inject(KhaltyApiService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);

  @ViewChild('mapHost', { static: true }) private readonly mapHost?: ElementRef<HTMLDivElement>;

  private map?: import('leaflet').Map;
  private marker?: import('leaflet').Marker;
  private leaflet?: typeof import('leaflet');

  protected readonly saving = signal(false);
  protected readonly errorMessage = signal('');
  protected name = '';
  protected description = '';
  protected addressLine1 = '';
  protected deliveryRadiusKm = '5';
  protected baseDeliveryFee = '45';
  protected latitude = DEFAULT_ADDRESS_COORDINATES.latitude;
  protected longitude = DEFAULT_ADDRESS_COORDINATES.longitude;

  constructor() {
    void this.load();
  }

  async ngAfterViewInit(): Promise<void> {
    await this.initializeMap();
  }

  protected async useCurrentLocation(): Promise<void> {
    try {
      const coordinates = await getBrowserCurrentCoordinates();
      await this.applyCoordinates(coordinates.latitude, coordinates.longitude, true);
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Unable to use this location.');
    }
  }

  protected async save(): Promise<void> {
    this.saving.set(true);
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
    } catch (error) {
      this.errorMessage.set(error instanceof ApiError ? error.message : 'Unable to save kitchen details.');
    } finally {
      this.saving.set(false);
    }
  }

  private async initializeMap(): Promise<void> {
    if (!this.mapHost?.nativeElement) {
      return;
    }

    const L = await import('leaflet');
    this.leaflet = L;
    const markerIcon = L.divIcon({
      className: '',
      html: buildAddressMapPinHtml(),
      iconSize: [36, 48],
      iconAnchor: [18, 48],
    });

    this.map = L.map(this.mapHost.nativeElement, {
      zoomControl: false,
      attributionControl: false,
    }).setView([this.latitude, this.longitude], 15);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(this.map);

    this.marker = L.marker([this.latitude, this.longitude], {
      draggable: true,
      icon: markerIcon,
    }).addTo(this.map);

    this.map.on('click', (event) => {
      void this.applyCoordinates(event.latlng.lat, event.latlng.lng, false);
    });

    this.marker.on('dragend', () => {
      const latLng = this.marker?.getLatLng();
      if (!latLng) {
        return;
      }

      void this.applyCoordinates(latLng.lat, latLng.lng, false);
    });

    queueMicrotask(() => this.map?.invalidateSize());
    this.destroyRef.onDestroy(() => this.map?.remove());
  }

  private async applyCoordinates(latitude: number, longitude: number, recenter: boolean): Promise<void> {
    this.latitude = latitude;
    this.longitude = longitude;
    this.marker?.setLatLng([latitude, longitude]);

    if (recenter) {
      this.map?.setView([latitude, longitude], this.map.getZoom(), { animate: true });
    }

    try {
      const addressDraft = await reverseGeocodeCoordinates({ latitude, longitude });
      this.zone.run(() => {
        this.addressLine1 = addressDraft.addressLine1;
      });
    } catch {
      // Ignore reverse geocode failures while dragging the map.
    }
  }

  private async load(): Promise<void> {
    try {
      const kitchen = await this.api.getKitchen();
      this.name = kitchen.kitchenName || kitchen.name || '';
      this.description = kitchen.description || '';
      this.deliveryRadiusKm = String(kitchen.deliveryRadiusKm || 5);
      this.baseDeliveryFee = String(kitchen.baseDeliveryFee || 45);
      this.latitude = kitchen.latitude || DEFAULT_ADDRESS_COORDINATES.latitude;
      this.longitude = kitchen.longitude || DEFAULT_ADDRESS_COORDINATES.longitude;
      this.addressLine1 = kitchen.addressLine1 || '';

      if (this.marker) {
        this.marker.setLatLng([this.latitude, this.longitude]);
        this.map?.setView([this.latitude, this.longitude], this.map?.getZoom() || 15, { animate: false });
      }

      if (!this.addressLine1 && kitchen.latitude && kitchen.longitude) {
        try {
          const addressDraft = await reverseGeocodeCoordinates({
            latitude: kitchen.latitude,
            longitude: kitchen.longitude,
          });
          this.addressLine1 = addressDraft.addressLine1;
        } catch {
          this.addressLine1 = '';
        }
      }
    } catch {
      // Keep defaults when the kitchen is not set up yet.
    }
  }
}
