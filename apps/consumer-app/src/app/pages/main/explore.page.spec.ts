import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CurrentAddressService } from '../../core/current-address.service';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { Address } from '../../core/models';
import { ExplorePage } from './explore.page';

describe('ExplorePage', () => {
  it('reloads nearby kitchens from the current selected address when re-entering the page', async () => {
    const addresses: Address[] = [
      {
        id: '11111111-1111-1111-1111-111111111111',
        label: 'Home',
        recipientName: 'Ahmed',
        addressLine1: 'Street 1',
        city: 'Cairo',
        governorate: 'Cairo',
        coordinates: {
          latitude: 30.117134,
          longitude: 31.591062,
        },
      },
    ];
    const selectedAddressId = signal(addresses[0].id);
    const api = {
      listAddresses: jasmine.createSpy('listAddresses').and.resolveTo(addresses),
      listNearbyKitchens: jasmine.createSpy('listNearbyKitchens').and.resolveTo([]),
    };

    await TestBed.configureTestingModule({
      imports: [ExplorePage],
      providers: [
        provideRouter([]),
        { provide: KhaltyApiService, useValue: api },
        {
          provide: CurrentAddressService,
          useValue: {
            selectedAddressId: selectedAddressId.asReadonly(),
            resolveSelectedAddressId: jasmine.createSpy('resolveSelectedAddressId').and.returnValue(addresses[0].id),
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ExplorePage);
    await fixture.whenStable();
    api.listNearbyKitchens.calls.reset();

    fixture.componentInstance.ionViewWillEnter?.();
    await fixture.whenStable();

    expect(api.listNearbyKitchens).toHaveBeenCalledWith(addresses[0].coordinates, { search: '' });
  });

  it('sends the search term to the backend nearby-kitchens query', async () => {
    const addresses: Address[] = [
      {
        id: '11111111-1111-1111-1111-111111111111',
        label: 'Home',
        recipientName: 'Ahmed',
        addressLine1: 'Street 1',
        city: 'Cairo',
        governorate: 'Cairo',
        coordinates: {
          latitude: 30.117134,
          longitude: 31.591062,
        },
      },
    ];
    const api = {
      listAddresses: jasmine.createSpy('listAddresses').and.resolveTo(addresses),
      listNearbyKitchens: jasmine.createSpy('listNearbyKitchens').and.resolveTo([]),
    };

    await TestBed.configureTestingModule({
      imports: [ExplorePage],
      providers: [
        provideRouter([]),
        { provide: KhaltyApiService, useValue: api },
        {
          provide: CurrentAddressService,
          useValue: {
            selectedAddressId: signal(addresses[0].id).asReadonly(),
            resolveSelectedAddressId: jasmine.createSpy('resolveSelectedAddressId').and.returnValue(addresses[0].id),
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ExplorePage);
    await fixture.whenStable();
    api.listNearbyKitchens.calls.reset();

    fixture.componentInstance.onSearchChange('grill');
    await new Promise((resolve) => window.setTimeout(resolve, 220));
    await fixture.whenStable();

    expect(api.listNearbyKitchens).toHaveBeenCalledWith(addresses[0].coordinates, { search: 'grill' });
  });
});
