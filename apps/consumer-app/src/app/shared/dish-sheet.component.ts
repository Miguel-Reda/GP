import { CommonModule } from '@angular/common';
import { Component, Input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonicModule, ModalController } from '@ionic/angular';
import { formatCurrency } from '../core/utils';

export interface DishSheetItem {
  id: string;
  kitchenId: string;
  name: string;
  kitchenName: string;
  description?: string | null;
  priceAmount: number;
  currency: string;
  imageUrl?: string;
}

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule],
  template: `
    <div class="sheet-shell">
      <button type="button" class="icon-button" style="width: 36px; height: 36px; border-radius: 18px;" (click)="dismiss()">
        <ion-icon name="close-outline"></ion-icon>
      </button>

      <img [src]="item.imageUrl" [alt]="item.name" style="width: 100%; height: 186px; border-radius: 26px; object-fit: cover; display: block;" />

      <section class="surface-card" style="padding: 16px; margin-top: 10px; box-shadow: 0 14px 26px rgba(170,78,64,0.08);">
        <div class="meta-row" style="align-items: flex-start;">
          <div>
            <div style="color: var(--khalty-title); font-size: 20px; font-weight: 900; line-height: 1.2;">{{ item.name }}</div>
            <div class="muted" style="font-size: 14px; font-weight: 600; margin-top: 4px;">{{ item.kitchenName }}</div>
          </div>
          <div style="color: var(--khalty-title); font-size: 20px; font-weight: 900; line-height: 1.3;">
            {{ formatCurrency(item.priceAmount, item.currency) }}
          </div>
        </div>

        <div class="section-copy" style="margin-top: 8px;">
          {{ item.description || 'A hearty tray for two with grilled chicken, kofta, herbed rice, roasted vegetables, and warm tahini on the side.' }}
        </div>

        <div class="chip-row" style="margin-top: 12px;">
          <span class="pill is-active">Best seller</span>
          <span class="pill">Serves 2</span>
        </div>
      </section>

      <section class="soft-card" style="padding: 14px 16px; margin-top: 10px;">
        <div style="color: var(--khalty-title); font-size: 16px; font-weight: 800; margin-bottom: 8px;">Special request</div>
        <div class="section-copy" style="margin-bottom: 8px;">No onions, extra tahini, or leave a note for the kitchen.</div>
        <textarea class="textarea-shell" [(ngModel)]="specialRequest" style="min-height: 50px; background: #fff;"></textarea>
      </section>

      <div class="meta-row" style="margin-top: 10px; align-items: center;">
        <div class="quantity-stepper" style="height: 50px; width: 116px; justify-content: space-between; padding-inline: 10px;">
          <button type="button" (click)="changeQuantity(-1)">−</button>
          <span style="min-width: 18px; text-align: center; font-size: 18px; font-weight: 800; color: var(--khalty-title);">{{ quantity() }}</span>
          <button type="button" style="background: var(--khalty-primary); color: #fff;" (click)="changeQuantity(1)">+</button>
        </div>
        <button class="primary-button" type="button" style="flex: 1 1 auto; justify-content: space-between; padding: 0 18px;" (click)="confirm()">
          <span>Add to cart</span>
          <span>{{ formatCurrency(item.priceAmount * quantity(), item.currency) }}</span>
        </button>
      </div>
    </div>
  `,
})
export class DishSheetComponent {
  @Input({ required: true }) item!: DishSheetItem;
  @Input() initialQuantity = 1;
  @Input() initialSpecialRequest = '';

  readonly quantity = signal(1);
  readonly formatCurrency = formatCurrency;

  specialRequest = '';

  constructor(private readonly modalController: ModalController) {}

  ngOnInit(): void {
    this.quantity.set(Math.max(1, this.initialQuantity));
    this.specialRequest = this.initialSpecialRequest;
  }

  changeQuantity(delta: number): void {
    this.quantity.update((value) => Math.max(1, value + delta));
  }

  dismiss(): void {
    void this.modalController.dismiss(null, 'cancel');
  }

  confirm(): void {
    void this.modalController.dismiss(
      {
        quantity: this.quantity(),
        specialRequest: this.specialRequest.trim(),
      },
      'confirm'
    );
  }
}
