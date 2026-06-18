import { Injectable, signal } from '@angular/core';

export interface CheckoutDraft {
  consumerAddressId: string;
  deliveryDate: string;
}

@Injectable({ providedIn: 'root' })
export class CheckoutDraftService {
  private readonly storageKey = 'khalty.consumer.checkout-draft';
  private readonly _draft = signal<CheckoutDraft | null>(this.readDraft());

  readonly draft = this._draft.asReadonly();

  setDraft(draft: CheckoutDraft | null): void {
    this._draft.set(draft);
    if (typeof window === 'undefined') {
      return;
    }

    if (!draft) {
      window.localStorage.removeItem(this.storageKey);
      return;
    }

    window.localStorage.setItem(this.storageKey, JSON.stringify(draft));
  }

  private readDraft(): CheckoutDraft | null {
    if (typeof window === 'undefined') {
      return null;
    }

    const rawValue = window.localStorage.getItem(this.storageKey);

    if (!rawValue) {
      return null;
    }

    try {
      return JSON.parse(rawValue) as CheckoutDraft;
    } catch {
      window.localStorage.removeItem(this.storageKey);
      return null;
    }
  }
}
