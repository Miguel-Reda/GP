import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { DESIGN_ASSETS } from '../core/design';

@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [CommonModule, RouterLink, IonicModule],
  template: `
    <div class="app-header">
      <a *ngIf="backLink; else brandButton" class="icon-button" [routerLink]="backLink" aria-label="Go back">
        <ion-icon name="chevron-back-outline"></ion-icon>
      </a>
      <ng-template #brandButton>
        <div class="brand-mark" aria-hidden="true">
          <img [src]="logoUrl" alt="" class="brand-mark__image" />
        </div>
      </ng-template>

      <div class="app-header__copy">
        <div class="app-header__title">{{ title }}</div>
        <div *ngIf="subtitle" class="app-header__subtitle">{{ subtitle }}</div>
      </div>

      <a *ngIf="rightLink && rightIcon" class="icon-button" [routerLink]="rightLink" [attr.aria-label]="rightLabel || title">
        <ion-icon [name]="rightIcon"></ion-icon>
      </a>

      <div *ngIf="rightText && !rightLink" class="app-header__meta">{{ rightText }}</div>
    </div>
  `,
})
export class PageHeaderComponent {
  readonly logoUrl = DESIGN_ASSETS.logo;

  @Input({ required: true }) title!: string;
  @Input() subtitle = '';
  @Input() backLink = '';
  @Input() rightLink = '';
  @Input() rightIcon = '';
  @Input() rightText = '';
  @Input() rightLabel = '';
}
