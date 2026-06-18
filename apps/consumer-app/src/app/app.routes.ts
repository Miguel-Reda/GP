import { Routes } from '@angular/router';
import { authGuard, guestGuard, verifyEmailGuard } from './core/auth.guards';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'onboarding/1',
    pathMatch: 'full',
  },
  {
    path: 'landing',
    loadComponent: () => import('./pages/landing/landing.page').then((m) => m.LandingPage),
  },
  {
    path: 'onboarding/:step',
    loadComponent: () => import('./pages/onboarding/onboarding.page').then((m) => m.OnboardingPage),
  },
  {
    path: 'sign-in',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/auth/sign-in.page').then((m) => m.SignInPage),
  },
  {
    path: 'sign-up',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/auth/sign-up.page').then((m) => m.SignUpPage),
  },
  {
    path: 'request-password-reset',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/auth/request-password-reset.page').then((m) => m.RequestPasswordResetPage),
  },
  {
    path: 'verify-email',
    canActivate: [verifyEmailGuard],
    loadComponent: () => import('./pages/auth/verify-email.page').then((m) => m.VerifyEmailPage),
  },
  {
    path: 'reset-password',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/auth/reset-password.page').then((m) => m.ResetPasswordPage),
  },
  {
    path: 'setup',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/profile/setup.page').then((m) => m.SetupPage),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-shell.component').then((m) => m.MainShellComponent),
    children: [
      {
        path: 'home',
        loadComponent: () => import('./pages/main/home.page').then((m) => m.HomePage),
      },
      {
        path: 'explore',
        loadComponent: () => import('./pages/main/explore.page').then((m) => m.ExplorePage),
      },
      {
        path: 'orders',
        loadComponent: () => import('./pages/main/orders.page').then((m) => m.OrdersPage),
      },
      {
        path: 'favorites',
        loadComponent: () => import('./pages/main/favorites.page').then((m) => m.FavoritesPage),
      },
      {
        path: 'profile',
        loadComponent: () => import('./pages/main/profile.page').then((m) => m.ProfilePage),
      },
      {
        path: 'kitchens/:kitchenId',
        loadComponent: () => import('./pages/kitchen/kitchen.page').then((m) => m.KitchenPage),
      },
    ],
  },
  {
    path: 'profile/personal-details',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/profile/personal-details.page').then((m) => m.PersonalDetailsPage),
  },
  {
    path: 'profile/addresses',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/profile/addresses.page').then((m) => m.AddressesPage),
  },
  {
    path: 'profile/addresses/new',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/profile/add-address.page').then((m) => m.AddAddressPage),
  },
  {
    path: 'profile/addresses/:addressId/edit',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/profile/add-address.page').then((m) => m.AddAddressPage),
  },
  {
    path: 'cart',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/checkout/cart.page').then((m) => m.CartPage),
  },
  {
    path: 'checkout',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/checkout/checkout.page').then((m) => m.CheckoutPage),
  },
  {
    path: 'orders/:orderId',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/order/order-detail.page').then((m) => m.OrderDetailPage),
  },
  {
    path: 'orders/:orderId/review',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/order/review-order.page').then((m) => m.ReviewOrderPage),
  },
  {
    path: '**',
    redirectTo: 'onboarding/1',
  },
];
