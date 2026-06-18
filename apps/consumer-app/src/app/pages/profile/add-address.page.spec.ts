import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { KhaltyApiService } from '../../core/khalty-api.service';
import { AddAddressPage } from './add-address.page';

describe('AddAddressPage', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IonicModule.forRoot(), AddAddressPage],
      providers: [
        {
          provide: KhaltyApiService,
          useValue: {
            createAddress: jasmine.createSpy('createAddress'),
            updateAddress: jasmine.createSpy('updateAddress'),
            listAddresses: jasmine.createSpy('listAddresses').and.resolveTo([]),
          },
        },
        {
          provide: Router,
          useValue: {
            navigateByUrl: jasmine.createSpy('navigateByUrl'),
          },
        },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({}),
            },
          },
        },
      ],
    }).compileComponents();
  });

  it('starts with blank address fields for new users', () => {
    const fixture = TestBed.createComponent(AddAddressPage);
    const component = fixture.componentInstance;

    expect(component.label).toBe('');
    expect(component.recipientName).toBe('');
    expect(component.addressLine1).toBe('');
    expect(component.city).toBe('');
    expect(component.governorate).toBe('');
  });

  it('does not recenter the map when coordinates come from tapping the map', async () => {
    const fixture = TestBed.createComponent(AddAddressPage);
    const component = fixture.componentInstance;
    const marker = {
      setLatLng: jasmine.createSpy('setLatLng'),
    };
    const map = {
      getZoom: jasmine.createSpy('getZoom').and.returnValue(16),
      setView: jasmine.createSpy('setView'),
    };

    component['marker'] = marker as never;
    component['map'] = map as never;

    spyOn(globalThis, 'fetch').and.resolveTo(
      new Response(
        JSON.stringify({
          features: [
            {
              properties: {
                geocoding: {
                  street: 'Tapped street',
                  city: 'Cairo',
                  state: 'Cairo',
                  label: 'Tapped street, Cairo',
                },
              },
            },
          ],
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
          },
        }
      )
    );

    await component['applyCoordinates'](
      {
        latitude: 30.117134,
        longitude: 31.591062,
      },
      { recenter: false }
    );

    expect(marker.setLatLng).toHaveBeenCalledWith([30.117134, 31.591062]);
    expect(map.setView).not.toHaveBeenCalled();
  });
});
