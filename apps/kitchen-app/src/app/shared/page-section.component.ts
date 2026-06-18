import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-page-section',
  standalone: true,
  imports: [CommonModule, RouterLink],
  styles: [`
    :host {
      display: block;
    }

    .page-section {
      display: block;
      padding: 18px;
    }

    .page-section--compact {
      padding: 12px;
    }

    .page-section__header {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-bottom: 14px;
    }

    .page-section__header--with-action {
      flex-direction: row;
      align-items: flex-start;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 16px;
    }

    .page-section__heading {
      min-width: 0;
    }

    .page-section__title {
      margin: 0;
      color: var(--khalty-title);
      font-size: 20px;
      font-weight: 800;
      line-height: 1.15;
    }

    .page-section__title--compact {
      font-size: 18px;
    }

    .page-section__subtitle {
      margin: 0;
      color: rgba(117, 90, 90, 0.94);
      font-size: 14px;
      line-height: 1.45;
    }

    .page-section__action {
      flex: 0 0 auto;
      color: var(--khalty-primary);
      font-size: 13px;
      font-weight: 800;
      line-height: 1.2;
      text-decoration: none;
      margin-left: auto;
      white-space: nowrap;
    }
  `],
  template: `
    <section
      class="page-section"
      [class.surface-card]="appearance === 'surface'"
      [class.soft-card]="appearance === 'soft'"
      [class.page-section--compact]="compact"
    >
      <div
        *ngIf="title || subtitle || actionLabel"
        class="page-section__header"
        [class.page-section__header--with-action]="!!actionLabel"
      >
        <div class="page-section__heading">
          <h2 *ngIf="title" class="page-section__title" [class.page-section__title--compact]="compactTitle">{{ title }}</h2>
          <p *ngIf="subtitle" class="page-section__subtitle">{{ subtitle }}</p>
        </div>
        <a *ngIf="actionLabel && actionLink" [routerLink]="actionLink" class="page-section__action">{{ actionLabel }}</a>
      </div>
      <ng-content></ng-content>
    </section>
  `,
})
export class PageSectionComponent {
  @Input() title = '';
  @Input() subtitle = '';
  @Input() appearance: 'surface' | 'soft' = 'surface';
  @Input() compact = false;
  @Input() compactTitle = false;
  @Input() actionLabel = '';
  @Input() actionLink: string | readonly unknown[] = '';
}
