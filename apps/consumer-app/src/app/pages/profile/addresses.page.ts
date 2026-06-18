import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { CurrentAddressService } from '../../core/current-address.service';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { Address } from '../../core/models';
import { PageHeaderComponent } from '../../shared/page-header.component';

@Component({
  standalone: true,
  imports: [CommonModule, RouterLink, IonicModule, PageHeaderComponent],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell consumer-shell--tight">
        <app-page-header title="Addresses" subtitle="Manage delivery locations" backLink="/profile"></app-page-header>

        <section class="surface-card" style="padding: 18px;">
          <h2 class="section-title" style="font-size: 20px; margin-bottom: 6px;">Saved addresses</h2>
          <p class="section-copy" style="margin: 0 0 18px;">Tap a saved place to update it or add another location.</p>

          <div *ngIf="errorMessage()" class="message-banner message-banner--error" style="margin-bottom: 14px;">
            {{ errorMessage() }}
          </div>

          <div style="display: flex; flex-direction: column; gap: 12px;">
            <div *ngFor="let address of addresses()" class="list-card" style="box-shadow: none; background: rgba(255,255,255,0.66); gap: 12px;">
              <button
                type="button"
                style="flex: 1 1 auto; border: 0; background: transparent; text-align: left; padding: 0;"
                (click)="edit(address.id)"
              >
                <div style="color: var(--khalty-title); font-size: 18px; font-weight: 800;">{{ address.label }}</div>
                <div class="muted">{{ address.addressLine1 }}, {{ address.city }}</div>
              </button>
              <button
                *ngIf="canRemoveAddresses()"
                class="secondary-button"
                type="button"
                style="width: auto; min-width: 98px;"
                (click)="remove(address.id)"
              >
                Remove
              </button>
            </div>
          </div>

          <a routerLink="/profile/addresses/new" class="primary-button" style="margin-top: 18px;">Add a new address</a>
        </section>
      </div>
    </ion-content>
  `,
})
export class AddressesPage {
  private readonly api = inject(KhaltyApiService);
  private readonly router = inject(Router);
  private readonly currentAddress = inject(CurrentAddressService);

  readonly addresses = signal<Address[]>([]);
  readonly errorMessage = signal('');
  readonly canRemoveAddresses = signal(false);

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    const addresses = await this.api.listAddresses();
    this.addresses.set(addresses);
    this.canRemoveAddresses.set(addresses.length > 1);
  }

  async remove(addressId: string): Promise<void> {
    this.errorMessage.set('');

    try {
      await this.api.deleteAddress(addressId);
      const remainingAddresses = this.addresses().filter((address) => address.id !== addressId);
      this.addresses.set(remainingAddresses);
      this.canRemoveAddresses.set(remainingAddresses.length > 1);
      this.currentAddress.resolveSelectedAddressId(remainingAddresses);
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Unable to remove the address.');
    }
  }

  openNew(): void {
    void this.router.navigateByUrl('/profile/addresses/new');
  }

  edit(addressId: string): void {
    void this.router.navigateByUrl(`/profile/addresses/${addressId}/edit`);
  }
}
