import { Injectable } from '@angular/core';
import { ToastController } from '@ionic/angular';

@Injectable({ providedIn: 'root' })
export class ToastService {
  private activeToast?: HTMLIonToastElement;

  constructor(private readonly toastController: ToastController) {}

  async show(message: string, duration = 2200): Promise<void> {
    if (!message) {
      return;
    }

    if (this.activeToast) {
      await this.activeToast.dismiss().catch(() => undefined);
      this.activeToast = undefined;
    }

    const toast = await this.toastController.create({
      message,
      duration,
      position: 'top',
      cssClass: 'khalty-toast',
    });

    this.activeToast = toast;
    await toast.present();
  }
}
