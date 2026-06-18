export interface AddressCoordinates {
  latitude: number;
  longitude: number;
}

export interface BrowserGeolocationLike {
  getCurrentPosition(
    success: (position: Pick<GeolocationPosition, 'coords'>) => void,
    error?: (error: Pick<GeolocationPositionError, 'message'>) => void,
    options?: PositionOptions
  ): void;
}

export interface ReverseGeocodeResponse {
  features?: Array<{
    properties?: {
      geocoding?: Record<string, string | undefined>;
    };
  }>;
}

export interface AddressDraft {
  label: string;
  addressLine1: string;
  city: string;
  governorate: string;
  coordinates: AddressCoordinates;
}

export const DEFAULT_ADDRESS_COORDINATES: AddressCoordinates = {
  latitude: 29.9619,
  longitude: 31.2566,
};

export function buildAddressMapPinHtml(): string {
  return `
    <svg viewBox="0 0 36 48" xmlns="http://www.w3.org/2000/svg" style="display:block; width:36px; height:48px; overflow:visible;">
      <path d="M18 2C10.268 2 4 8.268 4 16c0 10.144 12.294 24.954 13.902 26.848a.125.125 0 0 0 .196 0C19.706 40.954 32 26.144 32 16 32 8.268 25.732 2 18 2Z" fill="#7f0f1f"/>
      <path d="M18 44.4C15.8 41.7 6.5 29.74 6.5 16C6.5 9.65 11.65 4.5 18 4.5S29.5 9.65 29.5 16c0 13.74-9.3 25.7-11.5 28.4Z" fill="#cf5b52"/>
      <circle cx="18" cy="16" r="6.25" fill="#fff7f2"/>
      <circle cx="18" cy="16" r="3.25" fill="#7f0f1f"/>
    </svg>
  `.trim();
}

export function buildReverseGeocodeUrl(latitude: number, longitude: number): string {
  const url = new URL('https://nominatim.openstreetmap.org/reverse');
  url.searchParams.set('lat', String(latitude));
  url.searchParams.set('lon', String(longitude));
  url.searchParams.set('format', 'geocodejson');
  url.searchParams.set('addressdetails', '1');
  return url.toString();
}

export function buildAddressDraftFromReverseGeocode(
  payload: ReverseGeocodeResponse,
  coordinates: AddressCoordinates
): AddressDraft {
  const geocoding = payload.features?.[0]?.properties?.geocoding || {};
  const street = geocoding['street'] || geocoding['name'] || geocoding['label'] || 'Pinned location';
  const houseNumber = geocoding['housenumber'];
  const city =
    geocoding['city'] ||
    geocoding['town'] ||
    geocoding['county'] ||
    geocoding['district'] ||
    geocoding['locality'] ||
    'Cairo';
  const governorate = geocoding['state'] || geocoding['region'] || city;

  return {
    label: street.split(',')[0] || 'Pinned location',
    addressLine1: houseNumber ? `${street}, ${houseNumber}` : street,
    city,
    governorate,
    coordinates,
  };
}

export function getBrowserCurrentCoordinates(
  geolocation?: BrowserGeolocationLike | null
): Promise<AddressCoordinates> {
  const activeGeolocation =
    arguments.length > 0 ? geolocation : (globalThis.navigator?.geolocation as BrowserGeolocationLike | undefined);

  if (!activeGeolocation) {
    return Promise.reject(new Error('Browser geolocation is unavailable.'));
  }

  return new Promise((resolve, reject) => {
    activeGeolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (error) => {
        reject(new Error(error?.message || 'Unable to get your current location.'));
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  });
}

export async function reverseGeocodeCoordinates(coordinates: AddressCoordinates): Promise<AddressDraft> {
  const response = await fetch(buildReverseGeocodeUrl(coordinates.latitude, coordinates.longitude), {
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error('Unable to look up this location.');
  }

  const payload = (await response.json()) as ReverseGeocodeResponse;
  return buildAddressDraftFromReverseGeocode(payload, coordinates);
}
