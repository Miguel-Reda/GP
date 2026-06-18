import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';
import {
  Address,
  AuthSession,
  CartEnvelope,
  ConsumerPreferences,
  ConsumerProfile,
  FavoriteItem,
  HomeResponse,
  KitchenDetail,
  KitchenSummary,
  MenuSection,
  OrderDetail,
  OrderReview,
  OrderReviewPayload,
  OrderSummary,
  PricingQuote,
} from './models';
import { SessionService } from './session.service';

function buildLocationQuery(coordinates?: Address['coordinates']): string {
  if (!coordinates) {
    return '';
  }

  const query = new URLSearchParams({
    latitude: String(coordinates.latitude),
    longitude: String(coordinates.longitude),
  });

  return `?${query.toString()}`;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    readonly details?: unknown
  ) {
    super(message);
  }
}

@Injectable({ providedIn: 'root' })
export class KhaltyApiService {
  private readonly sessionService = inject(SessionService);
  private readonly apiBaseUrl = environment.apiBaseUrl;
  private refreshPromise: Promise<void> | null = null;

  async signup(payload: {
    displayName: string;
    email: string;
    phoneNumber?: string;
    password: string;
  }): Promise<{ session: AuthSession; verificationCode: string }> {
    const response = await this.requestResponse<AuthSession>('/auth/signup', {
      method: 'POST',
      body: {
        role: 'consumer',
        ...payload,
      },
      auth: false,
    });

    return {
      session: response.data,
      verificationCode: response.response.headers.get('X-Khalty-Email-Verification-Token') || '',
    };
  }

  login(payload: { email: string; password: string }): Promise<AuthSession> {
    return this.request<AuthSession>('/auth/login', {
      method: 'POST',
      body: payload,
      auth: false,
    });
  }

  verifyEmail(token: string): Promise<AuthSession> {
    return this.request<AuthSession>('/auth/verify-email', {
      method: 'POST',
      body: { token },
      auth: false,
    });
  }

  async requestPasswordReset(email: string): Promise<string> {
    const response = await this.requestResponse<{ ok: boolean }>('/auth/request-password-reset', {
      method: 'POST',
      body: { email },
      auth: false,
    });

    return response.response.headers.get('X-Khalty-Password-Reset-Token') || '';
  }

  resetPassword(payload: { token: string; password: string }): Promise<AuthSession> {
    return this.request<AuthSession>('/auth/reset-password', {
      method: 'POST',
      body: payload,
      auth: false,
    });
  }

  async logout(): Promise<void> {
    const refreshToken = this.sessionService.getRefreshToken();

    if (!refreshToken) {
      this.sessionService.clearSession();
      return;
    }

    await this.request('/auth/logout', {
      method: 'POST',
      body: { refreshToken },
      auth: false,
    });
    this.sessionService.clearSession();
  }

  getProfile(): Promise<ConsumerProfile> {
    return this.request('/consumer/profile');
  }

  updateProfile(payload: Partial<ConsumerProfile>): Promise<ConsumerProfile> {
    return this.request('/consumer/profile', { method: 'PUT', body: payload });
  }

  getPreferences(): Promise<ConsumerPreferences> {
    return this.request('/consumer/preferences');
  }

  updatePreferences(payload: ConsumerPreferences): Promise<ConsumerPreferences> {
    return this.request('/consumer/preferences', { method: 'PUT', body: payload });
  }

  getHome(coordinates?: Address['coordinates']): Promise<HomeResponse> {
    return this.request(`/consumer/home${buildLocationQuery(coordinates)}`);
  }

  async listNearbyKitchens(
    coordinates?: Address['coordinates'],
    options?: {
      search?: string;
    }
  ): Promise<KitchenSummary[]> {
    const location = coordinates || {
      latitude: 29.9619,
      longitude: 31.2566,
    };
    const query = new URLSearchParams({
      latitude: String(location.latitude),
      longitude: String(location.longitude),
      radiusKm: '12',
    });
    const search = options?.search?.trim();

    if (search) {
      query.set('search', search);
    }

    const response = await this.request<{ kitchens: KitchenSummary[] }>(
      `/kitchens/nearby?${query.toString()}`,
      {
        auth: false,
      }
    );
    return response.kitchens;
  }

  getKitchen(kitchenId: string): Promise<KitchenDetail> {
    return this.request(`/kitchens/${kitchenId}`, { auth: false });
  }

  async getKitchenMenu(kitchenId: string): Promise<MenuSection[]> {
    const response = await this.request<{ kitchenId: string; sections: MenuSection[] }>(`/kitchens/${kitchenId}/menu`, {
      auth: false,
    });
    return response.sections;
  }

  async listAddresses(): Promise<Address[]> {
    const response = await this.request<{ addresses: Address[] }>('/consumer/addresses');
    return response.addresses;
  }

  createAddress(payload: Omit<Address, 'id'>): Promise<Address> {
    return this.request('/consumer/addresses', { method: 'POST', body: payload });
  }

  updateAddress(addressId: string, payload: Omit<Address, 'id'>): Promise<Address> {
    return this.request(`/consumer/addresses/${addressId}`, { method: 'PUT', body: payload });
  }

  deleteAddress(addressId: string): Promise<{ ok: boolean; addressId: string }> {
    return this.request(`/consumer/addresses/${addressId}`, { method: 'DELETE' });
  }

  getCart(): Promise<CartEnvelope> {
    return this.request('/cart');
  }

  updateCart(payload: unknown): Promise<CartEnvelope> {
    return this.request('/cart', { method: 'PUT', body: payload });
  }

  quote(payload: {
    kitchenId: string;
    consumerAddressId: string;
    cartVersion: number;
    deliveryDate: string;
    items: Array<{ menuItemId: string; quantity: number }>;
  }): Promise<PricingQuote> {
    return this.request('/pricing/quote', { method: 'POST', body: payload });
  }

  placeOrder(payload: {
    kitchenId: string;
    consumerAddressId: string;
    cartVersion: number;
    deliveryDate: string;
    quoteHash: string;
    quoteExpiresAt: string;
    paymentMethod: 'cash_on_delivery';
  }): Promise<OrderDetail> {
    return this.request('/orders', {
      method: 'POST',
      body: payload,
      headers: {
        'Idempotency-Key': crypto.randomUUID(),
      },
    });
  }

  async listOrders(): Promise<OrderSummary[]> {
    const response = await this.request<{ orders: OrderSummary[] }>('/orders');
    return response.orders;
  }

  getOrder(orderId: string): Promise<OrderDetail> {
    return this.request(`/orders/${orderId}`);
  }

  createOrderReview(orderId: string, payload: OrderReviewPayload): Promise<OrderReview> {
    return this.request(`/orders/${orderId}/review`, {
      method: 'POST',
      body: payload,
    });
  }

  async listFavorites(): Promise<FavoriteItem[]> {
    const response = await this.request<{ favorites: FavoriteItem[] }>('/favorites');
    return response.favorites;
  }

  createFavorite(kitchenId: string): Promise<FavoriteItem> {
    return this.request('/favorites', { method: 'POST', body: { kitchenId } });
  }

  deleteFavorite(favoriteId: string): Promise<{ ok: boolean; favoriteId: string }> {
    return this.request(`/favorites/${favoriteId}`, { method: 'DELETE' });
  }

  private async request<T>(
    path: string,
    options: {
      method?: string;
      body?: unknown;
      auth?: boolean;
      headers?: Record<string, string>;
      retryOnAuthError?: boolean;
    } = {}
  ): Promise<T> {
    const response = await this.requestResponse<T>(path, options);
    return response.data;
  }

  private async requestResponse<T>(
    path: string,
    options: {
      method?: string;
      body?: unknown;
      auth?: boolean;
      headers?: Record<string, string>;
      retryOnAuthError?: boolean;
    } = {}
  ): Promise<{ data: T; response: Response }> {
    const {
      method = 'GET',
      body,
      auth = true,
      headers = {},
      retryOnAuthError = true,
    } = options;

    const requestHeaders = new Headers(headers);
    requestHeaders.set('Content-Type', 'application/json');

    if (auth) {
      const accessToken = this.sessionService.getAccessToken();

      if (accessToken) {
        requestHeaders.set('Authorization', `Bearer ${accessToken}`);
      }
    }

    const response = await fetch(`${this.apiBaseUrl}${path}`, {
      method,
      headers: requestHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    if (response.status === 401 && auth && retryOnAuthError && this.sessionService.getRefreshToken()) {
      await this.refreshSession();
      return this.requestResponse<T>(path, {
        ...options,
        retryOnAuthError: false,
      });
    }

    const data = (await this.readResponseBody(response)) as T & { error?: string; code?: string; details?: unknown };

    if (!response.ok) {
      throw new ApiError(
        typeof data?.error === 'string' ? data.error : `Request failed with status ${response.status}`,
        response.status,
        data?.code,
        data?.details
      );
    }

    return {
      data: data as T,
      response,
    };
  }

  private async refreshSession(): Promise<void> {
    if (this.refreshPromise) {
      await this.refreshPromise;
      return;
    }

    const refreshToken = this.sessionService.getRefreshToken();

    if (!refreshToken) {
      this.sessionService.clearSession();
      return;
    }

    this.refreshPromise = this.request<AuthSession>('/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
      auth: false,
      retryOnAuthError: false,
    })
      .then((session) => {
        this.sessionService.setSession(session);
      })
      .catch(() => {
        this.sessionService.clearSession();
      })
      .finally(() => {
        this.refreshPromise = null;
      });

    await this.refreshPromise;
  }

  private async readResponseBody(response: Response): Promise<unknown> {
    if (response.status === 204) {
      return null;
    }

    const text = await response.text();

    if (!text) {
      return null;
    }

    try {
      return JSON.parse(text) as unknown;
    } catch {
      return text;
    }
  }
}
