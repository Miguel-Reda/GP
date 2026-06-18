import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { AddressesPage } from './addresses.page';

describe('AddressesPage', () => {
  const singleAddress = [
    {
      id: '11111111-1111-1111-1111-111111111111',
      label: 'Home',
      recipientName: 'Ahmed',
      addressLine1: 'Street 14',
      city: 'Cairo',
      governorate: 'Cairo',
    },
  ];

  const multipleAddresses = [
    ...singleAddress,
    {
      id: '22222222-2222-2222-2222-222222222222',
      label: 'Work',
      recipientName: 'Ahmed',
      addressLine1: 'Road 9',
      city: 'Cairo',
      governorate: 'Cairo',
    },
  ];

  it('hides remove when only one saved address exists', async () => {
    await TestBed.configureTestingModule({
      imports: [IonicModule.forRoot(), AddressesPage],
      providers: [
        provideRouter([]),
        {
          provide: KhaltyApiService,
          useValue: {
            listAddresses: jasmine.createSpy('listAddresses').and.resolveTo(singleAddress),
            deleteAddress: jasmine.createSpy('deleteAddress'),
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(AddressesPage);
    await fixture.whenStable();

    expect(fixture.componentInstance.canRemoveAddresses()).toBeFalse();
    expect(fixture.nativeElement.textContent).not.toContain('Remove');
  });

  it('opens the edit screen when a saved address is tapped', async () => {
    await TestBed.configureTestingModule({
      imports: [IonicModule.forRoot(), AddressesPage],
      providers: [
        provideRouter([]),
        {
          provide: KhaltyApiService,
          useValue: {
            listAddresses: jasmine.createSpy('listAddresses').and.resolveTo(multipleAddresses),
            deleteAddress: jasmine.createSpy('deleteAddress'),
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(AddressesPage);
    await fixture.whenStable();
    const router = TestBed.inject(Router);
    spyOn(router, 'navigateByUrl').and.resolveTo(true);

    fixture.componentInstance.edit('22222222-2222-2222-2222-222222222222');

    expect(router.navigateByUrl).toHaveBeenCalledWith('/profile/addresses/22222222-2222-2222-2222-222222222222/edit');
  });
});
