import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { NavigationEnd, provideRouter, Router } from '@angular/router';
import { BottomNavComponent } from './bottom-nav.component';

describe('BottomNavComponent', () => {
  it('animates from the previous active tab index to the current route index on mount', fakeAsync(async () => {
    await TestBed.configureTestingModule({
      imports: [BottomNavComponent],
      providers: [
        provideRouter([
          { path: 'home', component: BottomNavComponent },
          { path: 'explore', component: BottomNavComponent },
        ]),
      ],
    }).compileComponents();

    const router = TestBed.inject(Router);
    await router.navigateByUrl('/home');

    const firstFixture = TestBed.createComponent(BottomNavComponent);
    firstFixture.detectChanges();
    tick(40);
    firstFixture.detectChanges();
    expect(firstFixture.componentInstance.indicatorTransform()).toBe('translateX(0%)');

    firstFixture.destroy();

    await router.navigateByUrl('/explore');

    const secondFixture = TestBed.createComponent(BottomNavComponent);
    secondFixture.detectChanges();
    expect(secondFixture.componentInstance.indicatorTransform()).toBe('translateX(0%)');

    tick(40);
    secondFixture.detectChanges();
    expect(secondFixture.componentInstance.indicatorTransform()).toBe('translateX(100%)');
  }));
});
