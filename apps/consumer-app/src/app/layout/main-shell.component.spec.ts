import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MainShellComponent } from './main-shell.component';

describe('MainShellComponent', () => {
  it('renders a shared bottom nav alongside the child router outlet', async () => {
    await TestBed.configureTestingModule({
      imports: [MainShellComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(MainShellComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelectorAll('app-bottom-nav').length).toBe(1);
    expect(fixture.nativeElement.querySelector('ion-router-outlet')).not.toBeNull();
  });
});
