import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-page-section',
  standalone: true,
  imports: [CommonModule],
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
  `],
  template: `
    <section
      class="page-section"
      [class.surface-card]="appearance === 'surface'"
      [class.soft-card]="appearance === 'soft'"
      [class.page-section--compact]="compact"
    >
      <div *ngIf="title || subtitle" class="page-section__header">
        <h2 *ngIf="title" class="page-section__title" [class.page-section__title--compact]="compactTitle">{{ title }}</h2>
        <p *ngIf="subtitle" class="page-section__subtitle">{{ subtitle }}</p>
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
}
