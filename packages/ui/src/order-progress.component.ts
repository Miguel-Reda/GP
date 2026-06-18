import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

export type OrderProgressState = 'complete' | 'current' | 'upcoming';

export type OrderProgressItem = {
  id: string;
  status: string;
  title: string;
  detail?: string;
  meta: string;
  state: OrderProgressState;
};

const ORDER_PROGRESS_FLOW = ['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered'];

@Component({
  selector: 'app-order-progress',
  standalone: true,
  imports: [CommonModule],
  styles: [`
    :host {
      display: block;
    }

    .order-progress {
      display: flex;
      flex-direction: column;
    }

    .order-progress__item {
      display: flex;
      gap: 14px;
      align-items: stretch;
    }

    .order-progress__rail {
      display: flex;
      flex: 0 0 16px;
      flex-direction: column;
      align-items: center;
      align-self: stretch;
    }

    .order-progress__dot {
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: var(--khalty-primary);
      box-shadow: 0 0 0 6px rgba(142, 15, 29, 0.06);
    }

    .order-progress__dot--current {
      background: #f2bd3d;
      box-shadow: 0 0 0 6px rgba(242, 189, 61, 0.18);
    }

    .order-progress__dot--upcoming {
      background: rgba(127, 15, 31, 0.12);
      box-shadow: none;
    }

    .order-progress__dot--delivered {
      background: var(--khalty-primary);
      box-shadow: 0 0 0 6px rgba(142, 15, 29, 0.1);
    }

    .order-progress__connector {
      width: 2px;
      min-height: 24px;
      margin-top: 6px;
      flex: 1 1 auto;
      border-radius: 999px;
      background: rgba(127, 15, 31, 0.16);
    }

    .order-progress__connector--muted {
      background: rgba(127, 15, 31, 0.08);
    }

    .order-progress__content {
      min-width: 0;
      padding-bottom: 18px;
    }

    .order-progress__item:last-child .order-progress__content {
      padding-bottom: 0;
    }

    .order-progress__title {
      margin: 0;
      color: var(--khalty-title);
      font-size: 17px;
      font-weight: 800;
      line-height: 1.2;
    }

    .order-progress__title--upcoming {
      color: rgba(143, 111, 115, 0.72);
    }

    .order-progress__meta {
      margin: 6px 0 0;
      color: rgba(128, 104, 104, 0.92);
      font-size: 13px;
      font-weight: 600;
      line-height: 1.35;
    }

    .order-progress__detail {
      margin: 4px 0 0;
      color: rgba(128, 104, 104, 0.92);
      font-size: 13px;
      font-weight: 600;
      line-height: 1.35;
    }

    .order-progress__meta--upcoming {
      color: rgba(143, 111, 115, 0.72);
      font-weight: 500;
    }

    .order-progress__detail--upcoming {
      color: rgba(143, 111, 115, 0.72);
      font-weight: 500;
    }
  `],
  template: `
    <div *ngIf="items.length; else emptyState" class="order-progress">
      <div *ngFor="let item of items; let isLast = last; trackBy: trackById" class="order-progress__item">
        <div class="order-progress__rail">
          <span
            class="order-progress__dot"
            [class.order-progress__dot--current]="item.state === 'current'"
            [class.order-progress__dot--upcoming]="item.state === 'upcoming'"
            [class.order-progress__dot--delivered]="item.state === 'current' && item.status === 'delivered'"
          ></span>
          <span
            *ngIf="!isLast"
            class="order-progress__connector"
            [class.order-progress__connector--muted]="item.state === 'upcoming'"
          ></span>
        </div>
        <div class="order-progress__content">
          <p class="order-progress__title" [class.order-progress__title--upcoming]="item.state === 'upcoming'">
            {{ item.title }}
          </p>
          <p
            *ngIf="item.detail"
            class="order-progress__detail"
            [class.order-progress__detail--upcoming]="item.state === 'upcoming'"
          >
            {{ item.detail }}
          </p>
          <p class="order-progress__meta" [class.order-progress__meta--upcoming]="item.state === 'upcoming'">
            {{ item.meta }}
          </p>
        </div>
      </div>
    </div>

    <ng-template #emptyState>
      <p style="margin: 0; color: rgba(128, 104, 104, 0.9); font-size: 14px;">Tracking details will appear here.</p>
    </ng-template>
  `,
})
export class OrderProgressComponent {
  @Input() items: OrderProgressItem[] = [];

  trackById(_index: number, item: OrderProgressItem): string {
    return item.id;
  }
}

export function getOrderProgressState(status: string, currentStatus?: string | null): OrderProgressState {
  if (!currentStatus) {
    return 'upcoming';
  }

  const statusIndex = ORDER_PROGRESS_FLOW.indexOf(status);
  const currentIndex = ORDER_PROGRESS_FLOW.indexOf(currentStatus);
  if (statusIndex === -1 || currentIndex === -1) {
    return 'upcoming';
  }

  if (statusIndex > currentIndex) {
    return 'upcoming';
  }

  if (statusIndex === currentIndex) {
    return 'current';
  }

  return 'complete';
}

export function formatOrderProgressMeta(occurredAt?: string | null, state?: OrderProgressState): string {
  if (state === 'upcoming' || !occurredAt) {
    return 'Pending';
  }

  const date = new Date(occurredAt);
  if (Number.isNaN(date.getTime())) {
    return 'Pending';
  }

  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}
