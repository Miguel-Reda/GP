import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { IonicModule, ModalController } from '@ionic/angular';
import { Address } from '../core/models';

@Component({
  standalone: true,
  imports: [CommonModule, IonicModule],
  template: `
    <div class="sheet-shell">
      <button type="button" class="icon-button" style="width: 36px; height: 36px; border-radius: 18px;" (click)="dismiss()">
        <ion-icon name="close-outline"></ion-icon>
      </button>

      <section class="surface-card" style="padding: 16px;">
        <div style="color: #7b2434; font-size: 14px; font-weight: 700; margin-bottom: 8px;">Delivery Address</div>
        <div style="display: flex; flex-direction: column; gap: 8px;">
          <button
            *ngFor="let address of addresses"
            type="button"
            class="list-card"
            [style.background]="selectedAddressId === address.id ? 'var(--khalty-primary-strong)' : '#fff'"
            [style.color]="selectedAddressId === address.id ? '#FFF8F3' : 'var(--khalty-title)'"
            [style.boxShadow]="selectedAddressId === address.id ? 'none' : 'inset 0 0 0 1px rgba(197,46,44,0.08)'"
            style="padding: 11px 12px;"
            (click)="select(address)"
          >
            <div style="text-align: left;">
              <div style="font-size: 14px; line-height: 19px;">{{ address.label }}</div>
              <div
                style="font-size: 12px; line-height: 15px;"
                [style.color]="selectedAddressId === address.id ? 'rgba(255,248,243,0.76)' : '#876B66'"
              >
                {{ address.addressLine1 }}, {{ address.city }}, {{ address.governorate }}
              </div>
            </div>
          </button>
        </div>
      </section>
    </div>
  `,
})
export class AddressPickerSheetComponent {
  @Input({ required: true }) addresses: Address[] = [];
  @Input() selectedAddressId = '';

  constructor(private readonly modalController: ModalController) {}

  dismiss(): void {
    void this.modalController.dismiss(null, 'cancel');
  }

  select(address: Address): void {
    void this.modalController.dismiss(address, 'confirm');
  }
}
