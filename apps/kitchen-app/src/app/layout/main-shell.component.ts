import { Component } from '@angular/core';
import { IonRouterOutlet } from '@ionic/angular/standalone';
import { BottomNavComponent } from '../shared/bottom-nav.component';

@Component({
  standalone: true,
  imports: [IonRouterOutlet, BottomNavComponent],
  template: `
    <ion-router-outlet></ion-router-outlet>
    <app-bottom-nav></app-bottom-nav>
  `,
})
export class MainShellComponent {}
