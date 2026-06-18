import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { map } from 'rxjs/operators';
import { KITCHEN_ONBOARDING_STEPS } from '../../core/design';
import { PageHeaderComponent } from '../../shared/page-header.component';

@Component({
  standalone: true,
  imports: [CommonModule, IonicModule, PageHeaderComponent],
  styles: [`
    .onboarding-step {
      display: flex;
      flex: 1 1 auto;
      flex-direction: column;
      animation: onboarding-step-enter 360ms cubic-bezier(0.22, 1, 0.36, 1);
      will-change: transform, opacity;
    }

    @keyframes onboarding-step-enter {
      from {
        opacity: 0;
        transform: translate3d(18px, 0, 0) scale(0.98);
      }

      to {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
      }
    }
  `],
  template: `
    <ion-content [fullscreen]="true">
      <div class="consumer-shell consumer-shell--tight">
        <app-page-header title="Khalty" subtitle="Kitchen operations, next day"></app-page-header>
        <div class="onboarding-step">
          <img
            [src]="step().imageUrl"
            [alt]="step().title"
            style="width: 100%; height: 370px; object-fit: cover; border-radius: 34px; display: block; margin-bottom: 24px;"
          />

          <h1 class="section-title section-title--xl" style="max-width: 320px; margin-bottom: 14px; white-space: pre-line;">
            {{ step().title }}
          </h1>
          <p class="section-copy" style="font-size: 18px; line-height: 1.35; margin: 0;">
            {{ step().description }}
          </p>

          <div style="margin-top: auto; display: flex; flex-direction: column; gap: 22px;">
            <div style="display: flex; justify-content: center; gap: 10px;">
              <span
                *ngFor="let index of [1, 2, 3]"
                [style.width.px]="index === step().step ? 24 : 8"
                [style.height.px]="8"
                [style.borderRadius.px]="999"
                [style.background]="index === step().step ? 'var(--khalty-primary)' : 'rgba(127, 15, 31, 0.16)'"
              ></span>
            </div>

            <button type="button" class="primary-button" (click)="next()">{{ step().buttonLabel }}</button>
          </div>
        </div>
      </div>
    </ion-content>
  `,
})
export class OnboardingPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly requestedStep = toSignal(
    this.route.paramMap.pipe(map((params) => Number(params.get('step') || '1'))),
    { initialValue: 1 }
  );

  protected readonly step = computed(() => {
    const value = this.requestedStep();
    return KITCHEN_ONBOARDING_STEPS.find((item) => item.step === value) || KITCHEN_ONBOARDING_STEPS[0];
  });

  protected next(): void {
    if (this.step().step < 3) {
      void this.router.navigate(['/onboarding', this.step().step + 1]);
      return;
    }

    void this.router.navigate(['/landing']);
  }
}
