import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

type SvgNode = {
  type: 'path' | 'circle';
  d?: string;
  cx?: number;
  cy?: number;
  r?: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  linecap?: string;
  linejoin?: string;
};

type IconDefinition = {
  viewBox: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  linecap?: string;
  linejoin?: string;
  nodes: SvgNode[];
};

const ICONS: Record<string, IconDefinition> = {
  back: {
    viewBox: '0 0 24 24',
    nodes: [{ type: 'path', d: 'M15 18 9 12l6-6' }],
  },
  search: {
    viewBox: '0 0 24 24',
    nodes: [
      { type: 'circle', cx: 11, cy: 11, r: 7 },
      { type: 'path', d: 'm21 21-4.3-4.3' },
    ],
  },
  pin: {
    viewBox: '0 0 24 24',
    nodes: [
      { type: 'path', d: 'M12 21s-6-4.35-6-11a6 6 0 1 1 12 0c0 6.65-6 11-6 11Z' },
      { type: 'circle', cx: 12, cy: 10, r: 2.5 },
    ],
  },
  cart: {
    viewBox: '0 0 24 24',
    nodes: [
      { type: 'circle', cx: 8, cy: 21, r: 1.5 },
      { type: 'circle', cx: 19, cy: 21, r: 1.5 },
      { type: 'path', d: 'M2.5 3h2l2.4 11.2a2 2 0 0 0 2 1.6h8.7a2 2 0 0 0 2-1.6L22 7H7' },
    ],
  },
  trays: {
    viewBox: '0 0 24 24',
    strokeWidth: 1.8,
    nodes: [
      { type: 'path', d: 'M7 8h10' },
      { type: 'path', d: 'M5 12h14' },
      { type: 'path', d: 'M8 16h8' },
      { type: 'path', d: 'M4 6l2 12h12l2-12' },
    ],
  },
  chicken: {
    viewBox: '0 0 24 24',
    strokeWidth: 1.8,
    nodes: [
      { type: 'path', d: 'M8 5c1 1 1 2 1 3s-.5 2-.5 3 1 2 3.5 2 4-1 4-3-2-3-2-5' },
      { type: 'path', d: 'M7 18c1-2 3-3 5-3s4 1 5 3' },
    ],
  },
  dessert: {
    viewBox: '0 0 24 24',
    strokeWidth: 1.8,
    nodes: [
      { type: 'path', d: 'M7 21h10' },
      { type: 'path', d: 'M8 17h8' },
      { type: 'path', d: 'M9 17c0-4 1.5-8 3-10 1.5 2 3 6 3 10' },
      { type: 'path', d: 'M10 7h4' },
    ],
  },
  grills: {
    viewBox: '0 0 24 24',
    strokeWidth: 1.8,
    nodes: [
      { type: 'path', d: 'M4 10h16' },
      { type: 'path', d: 'M6 10c0-3 2.5-5 6-5s6 2 6 5' },
      { type: 'path', d: 'M5 10l1 8h12l1-8' },
    ],
  },
  home: {
    viewBox: '0 0 24 24',
    nodes: [
      { type: 'path', d: 'M3 10.5 12 3l9 7.5' },
      { type: 'path', d: 'M5 9.5V21h14V9.5' },
    ],
  },
  orders: {
    viewBox: '0 0 24 24',
    nodes: [
      { type: 'path', d: 'M8 3h8l3 3v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z' },
      { type: 'path', d: 'M8 8h8' },
      { type: 'path', d: 'M8 12h8' },
      { type: 'path', d: 'M8 16h5' },
    ],
  },
  favorites: {
    viewBox: '0 0 24 24',
    nodes: [{ type: 'path', d: 'm12 21-1.4-1.3C5.4 15 2 11.9 2 8.1 2 5 4.4 2.6 7.5 2.6c1.8 0 3.5.8 4.5 2.2 1-1.4 2.7-2.2 4.5-2.2C19.6 2.6 22 5 22 8.1c0 3.8-3.4 6.9-8.6 11.6L12 21Z' }],
  },
  profile: {
    viewBox: '0 0 24 24',
    nodes: [
      { type: 'circle', cx: 12, cy: 8, r: 4 },
      { type: 'path', d: 'M5 20c1.5-3.5 4-5 7-5s5.5 1.5 7 5' },
    ],
  },
  plus: {
    viewBox: '0 0 24 24',
    strokeWidth: 2.4,
    linecap: 'round',
    nodes: [
      { type: 'path', d: 'M12 5v14' },
      { type: 'path', d: 'M5 12h14' },
    ],
  },
};

@Component({
  selector: 'app-svg-icon',
  standalone: true,
  imports: [CommonModule],
  template: `
    <svg
      [attr.width]="size"
      [attr.height]="size"
      [attr.viewBox]="icon.viewBox"
      [attr.fill]="icon.fill || 'none'"
      [attr.stroke]="icon.stroke || 'currentColor'"
      [attr.stroke-width]="icon.strokeWidth || 2"
      [attr.stroke-linecap]="icon.linecap || 'round'"
      [attr.stroke-linejoin]="icon.linejoin || 'round'"
      xmlns="http://www.w3.org/2000/svg"
      style="display: block; flex-shrink: 0;"
      aria-hidden="true"
    >
      <ng-container *ngFor="let node of icon.nodes">
        <path
          *ngIf="node.type === 'path'"
          [attr.d]="node.d"
          [attr.fill]="node.fill || 'none'"
          [attr.stroke]="node.stroke || icon.stroke || 'currentColor'"
          [attr.stroke-width]="node.strokeWidth || icon.strokeWidth || 2"
          [attr.stroke-linecap]="node.linecap || icon.linecap || 'round'"
          [attr.stroke-linejoin]="node.linejoin || icon.linejoin || 'round'"
        ></path>
        <circle
          *ngIf="node.type === 'circle'"
          [attr.cx]="node.cx"
          [attr.cy]="node.cy"
          [attr.r]="node.r"
          [attr.fill]="node.fill || 'none'"
          [attr.stroke]="node.stroke || icon.stroke || 'currentColor'"
          [attr.stroke-width]="node.strokeWidth || icon.strokeWidth || 2"
        ></circle>
      </ng-container>
    </svg>
  `,
})
export class SvgIconComponent {
  @Input({ required: true }) name!: string;
  @Input() size = 20;

  get icon(): IconDefinition {
    return ICONS[this.name] || ICONS['search'];
  }
}
