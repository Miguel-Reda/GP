import { computed, Injectable, signal } from '@angular/core';
import { ApiError, KhaltyApiService } from './khalty-api.service';
import { Cart } from './models';

@Injectable({ providedIn: 'root' })
export class CartStateService {
  private readonly _cart = signal<Cart | null>(null);
  private readonly _loaded = signal(false);

  readonly cart = this._cart.asReadonly();
  readonly itemCount = computed(() =>
    (this._cart()?.items || []).reduce((total, item) => total + item.quantity, 0)
  );

  constructor(private readonly api: KhaltyApiService) {}

  async ensureLoaded(): Promise<Cart | null> {
    if (!this._loaded()) {
      return this.refresh();
    }

    return this._cart();
  }

  async refresh(): Promise<Cart | null> {
    const envelope = await this.api.getCart();
    this.setCart(envelope.cart);
    return envelope.cart;
  }

  setCart(cart: Cart | null): void {
    this._cart.set(cart);
    this._loaded.set(true);
  }

  quantityFor(menuItemId: string): number {
    return this._cart()?.items.find((item) => item.menuItemId === menuItemId)?.quantity || 0;
  }

  noteFor(menuItemId: string): string {
    return this._cart()?.items.find((item) => item.menuItemId === menuItemId)?.note || '';
  }

  async setItemQuantity({
    kitchenId,
    menuItemId,
    quantity,
    note,
  }: {
    kitchenId: string;
    menuItemId: string;
    quantity: number;
    note?: string;
  }): Promise<Cart | null> {
    const currentCart = await this.ensureLoaded();

    if (currentCart && currentCart.kitchenId && currentCart.kitchenId !== kitchenId && currentCart.items.length > 0) {
      throw new ApiError(
        'Clear your current basket before adding items from another kitchen.',
        409,
        'CART_KITCHEN_CONFLICT',
        { currentKitchenId: currentCart.kitchenId }
      );
    }

    const nextItems = new Map(
      (currentCart?.items || []).map((item) => [
        item.menuItemId,
        { quantity: item.quantity, note: item.note || '' },
      ])
    );

    if (quantity <= 0) {
      nextItems.delete(menuItemId);
    } else {
      const current = nextItems.get(menuItemId);
      nextItems.set(menuItemId, {
        quantity,
        note: note !== undefined ? note.trim() : current?.note || '',
      });
    }

    if (!currentCart && nextItems.size === 0) {
      this.setCart(null);
      return null;
    }

    if (nextItems.size === 0) {
      const envelope = await this.api.updateCart({
        operation: 'clear',
        cartVersion: currentCart?.cartVersion || 1,
      });
      this.setCart(envelope.cart);
      return envelope.cart;
    }

    const envelope = await this.api.updateCart({
      operation: 'replace',
      kitchenId,
      cartVersion: currentCart ? currentCart.cartVersion : 1,
      items: Array.from(nextItems.entries()).map(([currentMenuItemId, currentItem]) => ({
        menuItemId: currentMenuItemId,
        quantity: currentItem.quantity,
        ...(currentItem.note ? { note: currentItem.note } : {}),
      })),
    });
    this.setCart(envelope.cart);
    return envelope.cart;
  }

  async replaceItems({
    kitchenId,
    items,
  }: {
    kitchenId: string;
    items: Array<{ menuItemId: string; quantity: number; note?: string }>;
  }): Promise<Cart | null> {
    const currentCart = await this.ensureLoaded();

    if (!items.length) {
      const envelope = await this.api.updateCart({
        operation: 'clear',
        cartVersion: currentCart?.cartVersion || 1,
      });
      this.setCart(envelope.cart);
      return envelope.cart;
    }

    const envelope = await this.api.updateCart({
      operation: 'replace',
      kitchenId,
      cartVersion: currentCart ? currentCart.cartVersion : 1,
      items: items.map((item) => {
        const current = currentCart?.items.find((cartItem) => cartItem.menuItemId === item.menuItemId);
        const note = item.note !== undefined ? item.note.trim() : current?.note || '';

        return {
          menuItemId: item.menuItemId,
          quantity: item.quantity,
          ...(note ? { note } : {}),
        };
      }),
    });
    this.setCart(envelope.cart);
    return envelope.cart;
  }
}
