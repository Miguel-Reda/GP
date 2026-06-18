import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { SvgIconComponent } from './svg-icon.component';

@Component({
  selector: 'app-profile-link-item',
  standalone: true,
  imports: [CommonModule, RouterLink, IonicModule, SvgIconComponent],
  styles: [`
    .profile-link-item {
      display: flex;
      align-items: center;
      gap: 14px;
      min-height: 60px;
      padding: 11px 12px;
      border-radius: 22px;
      color: inherit;
      text-decoration: none;
    }

    .profile-link-item__icon {
      width: 38px;
      height: 38px;
      border-radius: 14px;
      background: rgba(127, 15, 31, 0.06);
      color: var(--khalty-primary);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: 0 0 auto;
    }

    .profile-link-item__copy {
      min-width: 0;
      flex: 1 1 auto;
    }

    .profile-link-item__title {
      display: block;
      color: var(--khalty-title);
      font-size: 16px;
      font-weight: 800;
      line-height: 1.2;
    }

    .profile-link-item__subtitle {
      display: block;
      color: rgba(128, 104, 104, 0.9);
      font-size: 13px;
      line-height: 1.35;
      margin-top: 2px;
    }

    .profile-link-item__chevron {
      color: rgba(127, 15, 31, 0.44);
      font-size: 18px;
      flex: 0 0 auto;
    }
  `],
  template: `
    <a [routerLink]="link" class="profile-link-item">
      <span class="profile-link-item__icon">
        <app-svg-icon [name]="icon" [size]="18"></app-svg-icon>
      </span>
      <span class="profile-link-item__copy">
        <span class="profile-link-item__title">{{ title }}</span>
        <span class="profile-link-item__subtitle">{{ subtitle }}</span>
      </span>
      <ion-icon name="chevron-forward-outline" class="profile-link-item__chevron"></ion-icon>
    </a>
  `,
})
export class ProfileLinkItemComponent {
  @Input({ required: true }) link!: string;
  @Input({ required: true }) icon!: string;
  @Input({ required: true }) title!: string;
  @Input({ required: true }) subtitle!: string;
}
