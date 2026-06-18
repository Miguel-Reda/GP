import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { MenuManagementRefreshService } from '../../core/menu-management-refresh.service';
import { MenuCategoryGroup } from '../../core/models';
import { MenuManagementPage } from './menu-management.page';

const groups: MenuCategoryGroup[] = [
  {
    slug: 'trays',
    label: 'Trays',
    items: [
      {
        id: 'tray-1',
        name: 'Mixed grill tray',
        priceAmount: 220,
        categorySlug: 'trays',
        categoryName: 'Trays',
        isAvailable: true,
      },
    ],
  },
  {
    slug: 'chicken',
    label: 'Chicken',
    items: [
      {
        id: 'chicken-1',
        name: 'Roast chicken',
        priceAmount: 180,
        categorySlug: 'chicken',
        categoryName: 'Chicken',
        isAvailable: true,
      },
    ],
  },
  {
    slug: 'dessert',
    label: 'Dessert',
    items: [
      {
        id: 'dessert-1',
        name: 'Konafa cups',
        priceAmount: 90,
        categorySlug: 'dessert',
        categoryName: 'Dessert',
        isAvailable: false,
      },
    ],
  },
];

describe('MenuManagementPage', () => {
  it('renders category chips as scroll buttons without filtering sections', async () => {
    const api = {
      getMenuItems: jasmine.createSpy('getMenuItems').and.resolveTo({ items: [] }),
      mapMenuGroups: jasmine.createSpy('mapMenuGroups').and.returnValue(groups),
    };

    await TestBed.configureTestingModule({
      imports: [MenuManagementPage],
      providers: [provideRouter([]), { provide: KhaltyApiService, useValue: api }],
    }).compileComponents();

    const fixture = TestBed.createComponent(MenuManagementPage);
    fixture.componentInstance.ionViewWillEnter();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const headings = Array.from(fixture.nativeElement.querySelectorAll('h2')).map(
      (heading) => (heading as HTMLElement).textContent?.trim()
    );
    const chips = Array.from(fixture.nativeElement.querySelectorAll('.kitchen-tags .pill')).map(
      (chip) => (chip as HTMLElement).textContent?.trim()
    );

    expect(chips).toEqual(['Trays', 'Chicken', 'Dessert']);
    expect(headings).toEqual(['Trays', 'Chicken', 'Dessert']);
  });

  it('reloads menu items when a dish form invalidates the menu list', async () => {
    const api = {
      getMenuItems: jasmine.createSpy('getMenuItems').and.resolveTo({ items: [] }),
      mapMenuGroups: jasmine.createSpy('mapMenuGroups').and.returnValue(groups),
    };

    await TestBed.resetTestingModule().configureTestingModule({
      imports: [MenuManagementPage],
      providers: [provideRouter([]), { provide: KhaltyApiService, useValue: api }],
    }).compileComponents();

    const fixture = TestBed.createComponent(MenuManagementPage);
    const refresh = TestBed.inject(MenuManagementRefreshService);
    fixture.componentInstance.ionViewWillEnter();
    fixture.detectChanges();
    await fixture.whenStable();

    refresh.markChanged();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(api.getMenuItems).toHaveBeenCalledTimes(2);
  });
});
