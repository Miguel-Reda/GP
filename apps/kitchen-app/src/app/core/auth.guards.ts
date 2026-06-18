import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionService } from './session.service';

export const authGuard: CanActivateFn = () => {
  const router = inject(Router);
  const session = inject(SessionService);

  return session.isAuthenticated() ? true : router.parseUrl('/sign-in');
};

export const guestGuard: CanActivateFn = () => {
  const router = inject(Router);
  const session = inject(SessionService);

  return session.isAuthenticated() ? router.parseUrl('/dashboard') : true;
};

export const verifyEmailGuard: CanActivateFn = () => {
  const router = inject(Router);
  const session = inject(SessionService);
  const user = session.user();

  if (!session.isAuthenticated()) {
    return true;
  }

  if (!user?.emailVerifiedAt) {
    return true;
  }

  return router.parseUrl('/dashboard');
};
