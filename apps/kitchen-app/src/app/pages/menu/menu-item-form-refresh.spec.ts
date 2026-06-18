import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { MenuManagementRefreshService } from '../../core/menu-management-refresh.service';
import { AddMenuItemPage } from './add-menu-item.page';
import { EditMenuItemPage } from './edit-menu-item.page';

describe('menu item form refresh', () => {
  it('invalidates the menu list after adding a dish', async () => {
    const api = {
      getMenuItems: jasmine.createSpy('getMenuItems').and.resolveTo({
        categories: [{ id: 'category-1', name: 'Trays', slug: 'trays' }],
      }),
      createMenuItem: jasmine.createSpy('createMenuItem').and.resolveTo({ id: 'item-1' }),
    };

    await TestBed.configureTestingModule({
      imports: [AddMenuItemPage],
      providers: [
        provideRouter([]),
        { provide: KhaltyApiService, useValue: api },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(AddMenuItemPage);
    const refresh = TestBed.inject(MenuManagementRefreshService);
    const router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
    fixture.detectChanges();
    await fixture.whenStable();

    (fixture.componentInstance as any).name = 'Feteer';
    (fixture.componentInstance as any).priceAmount = '120';
    await (fixture.componentInstance as any).save();

    expect(api.createMenuItem).toHaveBeenCalledWith(
      jasmine.objectContaining({
        imageUrl: undefined,
      })
    );
    expect(refresh.revision()).toBe(1);
    expect(router.navigate).toHaveBeenCalledWith(['/menu']);
  });

  it('invalidates the menu list after editing a dish', async () => {
    const api = {
      getMenuItems: jasmine.createSpy('getMenuItems').and.resolveTo({
        categories: [{ id: 'category-1', name: 'Trays', slug: 'trays' }],
        items: [
          {
            id: 'item-1',
            menuCategoryId: 'category-1',
            name: 'Old name',
            priceAmount: 100,
            prepMinutes: 45,
            categorySlug: 'trays',
            categoryName: 'Trays',
            isAvailable: true,
          },
        ],
      }),
      updateMenuItem: jasmine.createSpy('updateMenuItem').and.resolveTo({
        id: 'item-1',
        name: 'New name',
        priceAmount: 120,
        categorySlug: 'trays',
        categoryName: 'Trays',
        isAvailable: true,
      }),
    };

    await TestBed.resetTestingModule().configureTestingModule({
      imports: [EditMenuItemPage],
      providers: [
        provideRouter([]),
        { provide: KhaltyApiService, useValue: api },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ menuItemId: 'item-1' }),
            },
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(EditMenuItemPage);
    const refresh = TestBed.inject(MenuManagementRefreshService);
    const router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
    fixture.detectChanges();
    await fixture.whenStable();

    (fixture.componentInstance as any).name = 'New name';
    (fixture.componentInstance as any).priceAmount = '120';
    await (fixture.componentInstance as any).save();

    expect(refresh.revision()).toBe(1);
    expect(router.navigate).toHaveBeenCalledWith(['/menu']);
  });
});
