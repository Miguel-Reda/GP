import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class CurrentAddressService {
  private readonly storageKey = 'khalty.consumer.current-address-id';
  private readonly _selectedAddressId = signal(this.readValue());

  readonly selectedAddressId = this._selectedAddressId.asReadonly();

  setSelectedAddressId(addressId: string): void {
    this._selectedAddressId.set(addressId);

    if (typeof window === 'undefined') {
      return;
    }

    if (!addressId) {
      window.localStorage.removeItem(this.storageKey);
      return;
    }

    window.localStorage.setItem(this.storageKey, addressId);
  }

  resolveSelectedAddressId(addresses: Array<{ id: string }>): string {
    const currentAddressId = this._selectedAddressId();

    if (currentAddressId && addresses.some((address) => address.id === currentAddressId)) {
      return currentAddressId;
    }

    const fallbackAddressId = addresses[0]?.id || '';
    this.setSelectedAddressId(fallbackAddressId);
    return fallbackAddressId;
  }

  private readValue(): string {
    if (typeof window === 'undefined') {
      return '';
    }

    return window.localStorage.getItem(this.storageKey) || '';
  }
}
