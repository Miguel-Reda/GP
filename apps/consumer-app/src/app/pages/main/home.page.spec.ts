import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ModalController } from '@ionic/angular';
import { CartStateService } from '../../core/cart-state.service';
import { CurrentAddressService } from '../../core/current-address.service';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { Address, HomeResponse } from '../../core/models';
import { HomePage } from './home.page';

describe('HomePage', () => {
  const addresses: Address[] = [
    {
      id: '11111111-1111-1111-1111-111111111111',
      label: 'Home',
      recipientName: 'Ahmed',
      addressLine1: 'Street 14',
      city: 'Maadi',
      governorate: 'Cairo',
      coordinates: {
        latitude: 29.9601,
        longitude: 31.256,
      },
    },
    {
      id: '22222222-2222-2222-2222-222222222222',
      label: 'Work',
      recipientName: 'Ahmed',
      addressLine1: 'Road 9',
      city: 'Nasr City',
      governorate: 'Cairo',
      coordinates: {
        latitude: 30.0502,
        longitude: 31.3451,
      },
    },
  ];

  const homeResponse: HomeResponse = {
    consumerUserId: 'consumer-1',
    preferences: {
      preferredCuisineTags: [],
      dietaryTags: [],
    },
    currentLocationLabel: 'Fallback location',
    quickCategories: [],
    featuredDishes: [],
    selectedKitchen: null,
    nearbyKitchens: [],
  };

  function createCurrentAddressStub(initialId = '') {
    const selectedAddressId = signal(initialId);
    return {
      selectedAddressId: selectedAddressId.asReadonly(),
      setSelectedAddressId: jasmine.createSpy('setSelectedAddressId').and.callFake((addressId: string) => {
        selectedAddressId.set(addressId);
      }),
      resolveSelectedAddressId: jasmine.createSpy('resolveSelectedAddressId').and.callFake((items: Address[]) => {
        const resolvedId = selectedAddressId() && items.some((item) => item.id === selectedAddressId())
          ? selectedAddressId()
          : (items[0]?.id || '');
        selectedAddressId.set(resolvedId);
        return resolvedId;
      }),
    };
  }

  it('loads the home feed using the resolved saved-address coordinates', async () => {
    const currentAddress = createCurrentAddressStub('');
    const api = {
      listAddresses: jasmine.createSpy('listAddresses').and.resolveTo(addresses),
      getHome: jasmine.createSpy('getHome').and.resolveTo(homeResponse),
    };

    await TestBed.configureTestingModule({
      imports: [HomePage],
      providers: [
        provideRouter([]),
        { provide: KhaltyApiService, useValue: api },
        { provide: CurrentAddressService, useValue: currentAddress },
        { provide: CartStateService, useValue: { quantityFor: () => 0, ensureLoaded: jasmine.createSpy('ensureLoaded').and.resolveTo(null) } },
      ],
    })
      .overrideProvider(ModalController, { useValue: { create: jasmine.createSpy('create') } })
      .compileComponents();

    const fixture = TestBed.createComponent(HomePage);
    await fixture.whenStable();

    expect(currentAddress.resolveSelectedAddressId).toHaveBeenCalledWith(addresses);
    expect(api.getHome).toHaveBeenCalledWith(addresses[0].coordinates);
    expect(fixture.componentInstance.locationLabel()).toBe('Home, Maadi');
  });

  it('reloads the home feed when the user selects a different saved address', async () => {
    const currentAddress = createCurrentAddressStub(addresses[0].id);
    const modal = {
      present: jasmine.createSpy('present').and.resolveTo(undefined),
      onWillDismiss: jasmine.createSpy('onWillDismiss').and.resolveTo({
        role: 'confirm',
        data: addresses[1],
      }),
    };
    const api = {
      listAddresses: jasmine.createSpy('listAddresses').and.resolveTo(addresses),
      getHome: jasmine.createSpy('getHome').and.resolveTo(homeResponse),
    };

    await TestBed.configureTestingModule({
      imports: [HomePage],
      providers: [
        provideRouter([]),
        { provide: KhaltyApiService, useValue: api },
        { provide: CurrentAddressService, useValue: currentAddress },
        { provide: CartStateService, useValue: { quantityFor: () => 0, ensureLoaded: jasmine.createSpy('ensureLoaded').and.resolveTo(null) } },
      ],
    })
      .overrideProvider(ModalController, { useValue: { create: jasmine.createSpy('create').and.resolveTo(modal) } })
      .compileComponents();

    const fixture = TestBed.createComponent(HomePage);
    await fixture.whenStable();
    api.getHome.calls.reset();
    api.listAddresses.calls.reset();

    await fixture.componentInstance.openAddressPicker();

    expect(currentAddress.setSelectedAddressId).toHaveBeenCalledWith(addresses[1].id);
    expect(api.getHome).toHaveBeenCalledWith(addresses[1].coordinates);
  });
});
