import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, DestroyRef, ElementRef, NgZone, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { ActivatedRoute, Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import {
  AddressCoordinates,
  DEFAULT_ADDRESS_COORDINATES,
  buildAddressMapPinHtml,
  getBrowserCurrentCoordinates,
  reverseGeocodeCoordinates,
} from '../../core/address-location';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { Address } from '../../core/models';
import { PageHeaderComponent } from '../../shared/page-header.component';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule, PageHeaderComponent],
  styles: [`
    .address-map {
      height: 248px;
      border-radius: 26px;
      overflow: hidden;
      position: relative;
      background: linear-gradient(180deg, rgba(255, 244, 240, 0.9), rgba(248, 228, 221, 0.95));
    }
  `],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell consumer-shell--tight">
        <app-page-header title="Addresses" [subtitle]="isEditing() ? 'Edit address' : 'Add a new address'"></app-page-header>

        <section class="surface-card" style="padding: 18px;">
          <h2 class="section-title" style="font-size: 20px; margin-bottom: 10px;">{{ isEditing() ? 'Edit address' : 'Add a new address' }}</h2>
          <p class="section-copy" style="font-size: 18px; line-height: 1.35; margin: 0 0 18px;">
            Drop a pin on the map or use your current location, then fill in the delivery details.
          </p>

          <div class="soft-card" style="padding: 16px; margin-bottom: 14px;">
            <div #mapHost class="address-map"></div>
          </div>

          <button class="secondary-button" type="button" style="margin-bottom: 18px;" [disabled]="locating()" (click)="useCurrentLocation()">
            <ion-icon name="locate-outline"></ion-icon>
            {{ locating() ? 'Finding location...' : 'Use current location' }}
          </button>

          <label class="field-label">Label</label>
          <input class="input-shell" [(ngModel)]="label" placeholder="Home" />

          <div style="height: 14px;"></div>

          <label class="field-label">Recipient name</label>
          <input class="input-shell" [(ngModel)]="recipientName" placeholder="Ahmed" />

          <div style="height: 14px;"></div>

          <label class="field-label">Address Line</label>
          <input class="input-shell" [(ngModel)]="addressLine1" placeholder="14 Street, Building 8" />

          <div style="height: 14px;"></div>

          <label class="field-label">City or Area</label>
          <input class="input-shell" [(ngModel)]="city" placeholder="Cairo" />

          <div style="height: 14px;"></div>

          <label class="field-label">Governorate</label>
          <input class="input-shell" [(ngModel)]="governorate" placeholder="Cairo Governorate" />

          <div *ngIf="errorMessage()" class="message-banner message-banner--error" style="margin-top: 14px;">
            {{ errorMessage() }}
          </div>

          <button class="primary-button" type="button" style="margin-top: 18px;" [disabled]="loading()" (click)="save()">
            <ion-spinner *ngIf="loading()" name="crescent"></ion-spinner>
            <span>{{ loading() ? 'Saving...' : (isEditing() ? 'Save changes' : 'Save address') }}</span>
          </button>
        </section>
      </div>
    </ion-content>
  `,
})
export class AddAddressPage implements OnInit, AfterViewInit {
  private readonly api = inject(KhaltyApiService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);

  @ViewChild('mapHost', { static: true }) private readonly mapHost?: ElementRef<HTMLDivElement>;

  private map?: import('leaflet').Map;
  private marker?: import('leaflet').Marker;
  private leaflet?: typeof import('leaflet');

  readonly loading = signal(false);
  readonly locating = signal(false);
  readonly errorMessage = signal('');
  readonly editingAddressId = signal<string | null>(null);
  readonly isEditing = computed(() => this.editingAddressId() !== null);

  label = '';
  recipientName = '';
  addressLine1 = '';
  city = '';
  governorate = '';
  latitude = DEFAULT_ADDRESS_COORDINATES.latitude;
  longitude = DEFAULT_ADDRESS_COORDINATES.longitude;

  async ngOnInit(): Promise<void> {
    const addressId = this.route.snapshot.paramMap.get('addressId');

    if (!addressId) {
      return;
    }

    this.editingAddressId.set(addressId);
    await this.loadAddressForEditing(addressId);
  }

  async ngAfterViewInit(): Promise<void> {
    await this.initializeMap();
  }

  async useCurrentLocation(): Promise<void> {
    this.locating.set(true);
    this.errorMessage.set('');

    try {
      if (Capacitor.isNativePlatform()) {
        const permissions = await Geolocation.checkPermissions();

        if (permissions.location !== 'granted') {
          const requested = await Geolocation.requestPermissions({ permissions: ['location'] });

          if (requested.location !== 'granted') {
            throw new Error('Location permission was denied.');
          }
        }
      }

      const coordinates = Capacitor.isNativePlatform()
        ? await Geolocation.getCurrentPosition({
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0,
          }).then((position) => ({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          }))
        : await getBrowserCurrentCoordinates();

      await this.applyCoordinates(coordinates, { recenter: true });
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Unable to get your current location.');
    } finally {
      this.locating.set(false);
    }
  }

  async save(): Promise<void> {
    if (!this.label || !this.recipientName || !this.addressLine1 || !this.city || !this.governorate) {
      this.errorMessage.set('Label, recipient name, address line, city, and governorate are required.');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    try {
      const payload: Omit<Address, 'id'> = {
        label: this.label,
        recipientName: this.recipientName,
        addressLine1: this.addressLine1,
        city: this.city,
        governorate: this.governorate,
        coordinates: {
          latitude: this.latitude,
          longitude: this.longitude,
        },
      };

      if (this.editingAddressId()) {
        await this.api.updateAddress(this.editingAddressId()!, payload);
        await this.router.navigateByUrl('/profile/addresses');
      } else {
        await this.api.createAddress(payload);
        await this.router.navigateByUrl('/home');
      }
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Unable to save the address.');
    } finally {
      this.loading.set(false);
    }
  }

  private async initializeMap(): Promise<void> {
    if (!this.mapHost?.nativeElement) {
      return;
    }

    const L = await import('leaflet');
    this.leaflet = L;

    const coordinates = this.currentCoordinates();
    const markerIcon = L.divIcon({
      className: '',
      html: buildAddressMapPinHtml(),
      iconSize: [36, 48],
      iconAnchor: [18, 48],
    });

    this.map = L.map(this.mapHost.nativeElement, {
      zoomControl: false,
      attributionControl: true,
    }).setView([coordinates.latitude, coordinates.longitude], 16);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(this.map);

    this.marker = L.marker([coordinates.latitude, coordinates.longitude], {
      draggable: true,
      icon: markerIcon,
    }).addTo(this.map);

    this.map.on('click', (event) => {
      void this.applyCoordinates({
        latitude: event.latlng.lat,
        longitude: event.latlng.lng,
      }, { recenter: false });
    });

    this.marker.on('dragend', () => {
      const latLng = this.marker?.getLatLng();

      if (!latLng) {
        return;
      }

      void this.applyCoordinates({
        latitude: latLng.lat,
        longitude: latLng.lng,
      }, { recenter: false });
    });

    queueMicrotask(() => this.map?.invalidateSize());
    this.destroyRef.onDestroy(() => this.map?.remove());
  }

  private currentCoordinates(): AddressCoordinates {
    return {
      latitude: this.latitude,
      longitude: this.longitude,
    };
  }

  private async loadAddressForEditing(addressId: string): Promise<void> {
    try {
      const address = (await this.api.listAddresses()).find((candidate) => candidate.id === addressId);

      if (!address) {
        this.errorMessage.set('Address was not found.');
        return;
      }

      this.hydrateFormFromAddress(address);
      this.syncMapToCoordinates(address.coordinates, true);
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Unable to load the address.');
    }
  }

  private async applyCoordinates(
    coordinates: AddressCoordinates,
    options: { recenter?: boolean } = {}
  ): Promise<void> {
    this.latitude = coordinates.latitude;
    this.longitude = coordinates.longitude;

    this.marker?.setLatLng([coordinates.latitude, coordinates.longitude]);

    if (options.recenter !== false) {
      this.map?.setView([coordinates.latitude, coordinates.longitude], this.map.getZoom(), { animate: true });
    }

    try {
      const draft = await reverseGeocodeCoordinates(coordinates);

      this.zone.run(() => {
        this.addressLine1 = draft.addressLine1;
        this.city = draft.city;
        this.governorate = draft.governorate;
        this.label = this.label === 'Home' || this.label === 'Pinned location' ? draft.label : this.label;
      });
    } catch (error) {
      this.zone.run(() => {
        this.errorMessage.set(error instanceof Error ? error.message : 'Unable to look up this location.');
      });
    }
  }

  private hydrateFormFromAddress(address: Address): void {
    this.label = address.label;
    this.recipientName = address.recipientName;
    this.addressLine1 = address.addressLine1;
    this.city = address.city;
    this.governorate = address.governorate;

    if (address.coordinates) {
      this.latitude = address.coordinates.latitude;
      this.longitude = address.coordinates.longitude;
    }
  }

  private syncMapToCoordinates(coordinates: AddressCoordinates | undefined, recenter: boolean): void {
    if (!coordinates) {
      return;
    }

    this.latitude = coordinates.latitude;
    this.longitude = coordinates.longitude;
    this.marker?.setLatLng([coordinates.latitude, coordinates.longitude]);

    if (recenter) {
      this.map?.setView([coordinates.latitude, coordinates.longitude], this.map.getZoom(), { animate: false });
    }
  }
}
