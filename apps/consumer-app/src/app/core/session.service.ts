import { Injectable, computed, signal } from '@angular/core';
import { AuthSession } from './models';

@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly sessionStorageKey = 'khalty.consumer.session';
  private readonly verificationCodeStorageKey = 'khalty.consumer.verify-code';
  private readonly resetCodeStorageKey = 'khalty.consumer.reset-code';
  private readonly _session = signal<AuthSession | null>(this.readJson<AuthSession>(this.sessionStorageKey));

  readonly session = this._session.asReadonly();
  readonly isAuthenticated = computed(() => this._session() !== null);
  readonly user = computed(() => this._session()?.user ?? null);

  setSession(session: AuthSession | null): void {
    this._session.set(session);
    this.writeJson(this.sessionStorageKey, session);
  }

  clearSession(): void {
    this.setSession(null);
  }

  getAccessToken(): string | null {
    return this._session()?.accessToken || null;
  }

  getRefreshToken(): string | null {
    return this._session()?.refreshToken || null;
  }

  setPendingVerificationCode(code: string | null): void {
    this.writeValue(this.verificationCodeStorageKey, code);
  }

  getPendingVerificationCode(): string {
    return this.readValue(this.verificationCodeStorageKey);
  }

  setPendingResetCode(code: string | null): void {
    this.writeValue(this.resetCodeStorageKey, code);
  }

  getPendingResetCode(): string {
    return this.readValue(this.resetCodeStorageKey);
  }

  private readJson<T>(key: string): T | null {
    if (typeof window === 'undefined') {
      return null;
    }

    const rawValue = window.localStorage.getItem(key);

    if (!rawValue) {
      return null;
    }

    try {
      return JSON.parse(rawValue) as T;
    } catch {
      window.localStorage.removeItem(key);
      return null;
    }
  }

  private writeJson(key: string, value: unknown): void {
    if (typeof window === 'undefined') {
      return;
    }

    if (value === null) {
      window.localStorage.removeItem(key);
      return;
    }

    window.localStorage.setItem(key, JSON.stringify(value));
  }

  private readValue(key: string): string {
    if (typeof window === 'undefined') {
      return '';
    }

    return window.localStorage.getItem(key) || '';
  }

  private writeValue(key: string, value: string | null): void {
    if (typeof window === 'undefined') {
      return;
    }

    if (!value) {
      window.localStorage.removeItem(key);
      return;
    }

    window.localStorage.setItem(key, value);
  }
}
