import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';
import {
  AuthSession,
  CapacityResponse,
  ChefOrdersListItem,
  ChefProfile,
  DashboardSummary,
  DeliveryBoard,
  EarningsSnapshot,
  KitchenProfile,
  MenuCategoryGroup,
  MenuCategoryOption,
  MenuItem,
  OrderDetail,
  PrepPlan,
} from './models';
import { SessionService } from './session.service';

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
        role: 'chef',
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
    return this.request('/auth/login', {
      method: 'POST',
      body: payload,
      auth: false,
    });
  }

  verifyEmail(payload: { code: string }): Promise<AuthSession> {
    return this.request('/auth/verify-email', {
      method: 'POST',
      body: { token: payload.code },
      auth: true,
    });
  }

  requestPasswordReset(payload: { email: string }): Promise<{ resetCode: string }> {
    return this.requestResponse('/auth/request-password-reset', {
      method: 'POST',
      body: payload,
      auth: false,
    }).then(({ response }) => ({
      resetCode: response.headers.get('X-Khalty-Password-Reset-Token') || '',
    }));
  }

  resetPassword(payload: { code: string; password: string }): Promise<AuthSession> {
    return this.request('/auth/reset-password', {
      method: 'POST',
      body: { token: payload.code, password: payload.password },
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

  getProfile(): Promise<ChefProfile> {
    return this.request('/chef/profile');
  }

  updateProfile(payload: Partial<ChefProfile>): Promise<ChefProfile> {
    return this.request('/chef/profile', { method: 'PUT', body: payload });
  }

  setupKitchen(payload: Record<string, unknown>): Promise<KitchenProfile> {
    return this.request('/chef/setup-kitchen', { method: 'POST', body: payload });
  }

  getKitchen(): Promise<KitchenProfile> {
    return this.request('/chef/kitchen');
  }

  getDashboard(): Promise<DashboardSummary> {
    return this.request('/chef/dashboard');
  }

  getCapacity(): Promise<CapacityResponse> {
    return this.request('/chef/capacity');
  }

  updateCapacityDay(
    capacityDate: string,
    payload: {
      maxOrders?: number;
      isClosed: boolean;
      orderCutoffTime: string;
      applyTo: 'selected_day_only' | 'selected_and_upcoming_days';
      perDishLimits: Array<{ menuItemId: string; limit: number }>;
    }
  ): Promise<unknown> {
    return this.request(`/chef/capacity/${capacityDate}`, {
      method: 'PUT',
      body: payload,
    });
  }

  getMenuItems(): Promise<{ items?: MenuItem[]; menuItems?: MenuItem[]; categories?: MenuCategoryOption[] }> {
    return this.request('/chef/menu-items');
  }

  createMenuItem(payload: Record<string, unknown>): Promise<MenuItem> {
    return this.request('/chef/menu-items', { method: 'POST', body: payload });
  }

  updateMenuItem(menuItemId: string, payload: Record<string, unknown>): Promise<MenuItem> {
    return this.request(`/chef/menu-items/${menuItemId}`, { method: 'PUT', body: payload });
  }

  updateMenuAvailability(menuItemId: string, payload: { isAvailable: boolean }): Promise<MenuItem> {
    return this.request(`/chef/menu-items/${menuItemId}/availability`, {
      method: 'PATCH',
      body: payload,
    });
  }

  deleteMenuItem(menuItemId: string): Promise<void> {
    return this.request(`/chef/menu-items/${menuItemId}`, {
      method: 'DELETE',
    });
  }

  getChefOrders(): Promise<{ orders: ChefOrdersListItem[] }> {
    return this.request('/chef/orders');
  }

  getOrderDetail(orderId: string): Promise<OrderDetail> {
    return this.request(`/chef/orders/${orderId}`);
  }

  updateOrderStatus(orderId: string, status: string): Promise<{ status: string }> {
    return this.request(`/chef/orders/${orderId}/status`, {
      method: 'PATCH',
      body: { status },
    });
  }

  getDeliveryBoard(): Promise<DeliveryBoard> {
    return this.request('/chef/delivery');
  }

  getPrepPlan(): Promise<PrepPlan> {
    return this.request('/chef/prep-plan');
  }

  getEarnings(period: 'today' | 'week' | 'month'): Promise<EarningsSnapshot> {
    return this.request(`/chef/earnings?period=${period}`);
  }

  mapMenuGroups(items: MenuItem[]): MenuCategoryGroup[] {
    const groups = new Map<string, MenuCategoryGroup>();

    for (const item of items) {
      if (!groups.has(item.categorySlug)) {
        groups.set(item.categorySlug, {
          slug: item.categorySlug,
          label: item.categoryName,
          items: [],
        });
      }

      groups.get(item.categorySlug)?.items.push(item);
    }

    return Array.from(groups.values());
  }

  private request<T>(
    path: string,
    options: {
      method?: string;
      body?: unknown;
      auth?: boolean;
      headers?: Record<string, string>;
      retryOnAuthError?: boolean;
    } = {}
  ): Promise<T> {
    return this.requestResponse<T>(path, options).then((result) => result.data);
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
      let accessToken = this.sessionService.getAccessToken();
      const refreshToken = this.sessionService.getRefreshToken();

      if (accessToken && refreshToken && this.isJwtExpired(accessToken)) {
        await this.refreshSession();
        accessToken = this.sessionService.getAccessToken();
      }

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

  private isJwtExpired(token: string): boolean {
    try {
      const payload = this.decodeJwtPayload(token);

      if (typeof payload?.['exp'] !== 'number') {
        return false;
      }

      return payload['exp'] * 1000 <= Date.now() + 30_000;
    } catch {
      return false;
    }
  }

  private decodeJwtPayload(token: string): Record<string, unknown> | null {
    const [, payload] = token.split('.');

    if (!payload || typeof atob !== 'function') {
      return null;
    }

    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const normalized = `${base64}${'='.repeat((4 - (base64.length % 4)) % 4)}`;

    return JSON.parse(atob(normalized)) as Record<string, unknown>;
  }
}
