import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { SvgIconComponent } from './svg-icon.component';

@Component({
  selector: 'app-bottom-nav',
  standalone: true,
  imports: [CommonModule, RouterLink, SvgIconComponent],
  template: `
    <nav class="bottom-bar bottom-bar--kitchen" aria-label="Primary">
      <span class="bottom-bar__indicator bottom-bar__indicator--kitchen" [style.transform]="indicatorTransform()"></span>
      <a
        *ngFor="let item of items"
        class="bottom-bar__link"
        [class.is-active]="isActive(item.path)"
        [routerLink]="item.path"
        [attr.aria-label]="item.label"
      >
        <app-svg-icon [name]="item.icon" [size]="20"></app-svg-icon>
      </a>
    </nav>
  `,
})
export class BottomNavComponent {
  private static lastActiveIndex = 0;

  private readonly router = inject(Router);
  private readonly indicatorIndex = signal(BottomNavComponent.lastActiveIndex);
  private readonly routerSubscription: Subscription;
  private mountAnimationTimeoutId?: number;

  readonly items = [
    { label: 'Dashboard', path: '/dashboard', icon: 'home' },
    { label: 'Orders', path: '/orders', icon: 'orders' },
    { label: 'Delivery', path: '/delivery', icon: 'pin' },
    { label: 'Profile', path: '/profile', icon: 'profile' },
  ];

  constructor() {
    const currentIndex = this.currentIndex();
    this.indicatorIndex.set(BottomNavComponent.lastActiveIndex);

    this.mountAnimationTimeoutId = window.setTimeout(() => {
      this.indicatorIndex.set(currentIndex);
      BottomNavComponent.lastActiveIndex = currentIndex;
      this.mountAnimationTimeoutId = undefined;
    }, 32);

    this.routerSubscription = this.router.events.subscribe((event) => {
      if (!(event instanceof NavigationEnd)) {
        return;
      }

      const nextIndex = this.currentIndex();
      this.indicatorIndex.set(nextIndex);
      BottomNavComponent.lastActiveIndex = nextIndex;
    });
  }

  ngOnDestroy(): void {
    if (this.mountAnimationTimeoutId !== undefined) {
      window.clearTimeout(this.mountAnimationTimeoutId);
    }

    this.routerSubscription.unsubscribe();
  }

  isActive(path: string): boolean {
    if (path === '/orders' && this.router.url.startsWith('/menu')) {
      return true;
    }

    if (path === '/profile' && (this.router.url.startsWith('/capacity') || this.router.url.startsWith('/insights'))) {
      return true;
    }

    return this.router.url === path || this.router.url.startsWith(`${path}/`);
  }

  indicatorTransform(): string {
    return `translateX(${this.indicatorIndex() * 100}%)`;
  }

  private currentIndex(): number {
    const activeIndex = this.items.findIndex((item) => this.isActive(item.path));
    return activeIndex === -1 ? 0 : activeIndex;
  }
}
