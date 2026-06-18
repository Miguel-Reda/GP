import {
  BrowserGeolocationLike,
  buildAddressMapPinHtml,
  buildAddressDraftFromReverseGeocode,
  buildReverseGeocodeUrl,
  DEFAULT_ADDRESS_COORDINATES,
  getBrowserCurrentCoordinates,
} from './address-location';

describe('buildReverseGeocodeUrl', () => {
  it('uses the official Nominatim reverse endpoint with geocodejson output', () => {
    expect(buildReverseGeocodeUrl(29.9619, 31.2566)).toContain(
      'https://nominatim.openstreetmap.org/reverse?lat=29.9619&lon=31.2566&format=geocodejson&addressdetails=1'
    );
  });
});

describe('buildAddressDraftFromReverseGeocode', () => {
  it('extracts stable address fields from geocodejson properties', () => {
    const draft = buildAddressDraftFromReverseGeocode(
      {
        features: [
          {
            properties: {
              geocoding: {
                street: 'Street 14',
                housenumber: '8',
                district: 'Maadi',
                city: 'Cairo',
                state: 'Cairo Governorate',
                label: '8 Street 14, Maadi, Cairo, Cairo Governorate, Egypt',
              },
            },
          },
        ],
      },
      DEFAULT_ADDRESS_COORDINATES
    );

    expect(draft.addressLine1).toBe('Street 14, 8');
    expect(draft.city).toBe('Cairo');
    expect(draft.governorate).toBe('Cairo Governorate');
    expect(draft.label).toBe('Street 14');
    expect(draft.coordinates).toEqual(DEFAULT_ADDRESS_COORDINATES);
  });

  it('falls back gracefully when detailed address parts are missing', () => {
    const draft = buildAddressDraftFromReverseGeocode(
      {
        features: [
          {
            properties: {
              geocoding: {
                name: 'Unknown point',
                county: 'Giza',
                state: 'Giza Governorate',
                label: 'Unknown point, Giza, Egypt',
              },
            },
          },
        ],
      },
      { latitude: 30.0, longitude: 31.0 }
    );

    expect(draft.addressLine1).toBe('Unknown point');
    expect(draft.city).toBe('Giza');
    expect(draft.governorate).toBe('Giza Governorate');
    expect(draft.label).toBe('Unknown point');
    expect(draft.coordinates).toEqual({ latitude: 30.0, longitude: 31.0 });
  });
});

describe('buildAddressMapPinHtml', () => {
  it('returns inline svg markup for a visible map pin', () => {
    const pinHtml = buildAddressMapPinHtml();

    expect(pinHtml).toContain('<svg');
    expect(pinHtml).toContain('viewBox="0 0 36 48"');
    expect(pinHtml).toContain('#7f0f1f');
    expect(pinHtml).not.toContain('translate(');
  });
});

describe('getBrowserCurrentCoordinates', () => {
  it('resolves the browser geolocation coordinates exactly', async () => {
    const coordinates = await getBrowserCurrentCoordinates({
      getCurrentPosition: (success) => {
        success({
          coords: {
            latitude: 30.117134,
            longitude: 31.591062,
          },
        } as Pick<GeolocationPosition, 'coords'>);
      },
    } as BrowserGeolocationLike);

    expect(coordinates).toEqual({
      latitude: 30.117134,
      longitude: 31.591062,
    });
  });

  it('rejects when browser geolocation is unavailable', async () => {
    await expectAsync(getBrowserCurrentCoordinates(undefined)).toBeRejectedWithError(
      'Browser geolocation is unavailable.'
    );
  });
});
