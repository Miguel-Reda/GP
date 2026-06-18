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
    loadComponent: () => import('./pages/auth/landing.page').then((m) => m.LandingPage),
  },
  {
    path: 'onboarding/:step',
    loadComponent: () => import('./pages/auth/onboarding.page').then((m) => m.OnboardingPage),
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
    path: 'setup-kitchen',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/profile/setup-kitchen.page').then((m) => m.SetupKitchenPage),
  },
  {
    path: 'menu-first',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/menu/add-first-dish.page').then((m) => m.AddFirstDishPage),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/main-shell.component').then((m) => m.MainShellComponent),
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./pages/main/dashboard.page').then((m) => m.DashboardPage),
      },
      {
        path: 'orders',
        loadComponent: () => import('./pages/main/orders.page').then((m) => m.OrdersPage),
      },
      {
        path: 'menu',
        loadComponent: () => import('./pages/menu/menu-management.page').then((m) => m.MenuManagementPage),
      },
      {
        path: 'delivery',
        loadComponent: () => import('./pages/main/delivery.page').then((m) => m.DeliveryPage),
      },
      {
        path: 'profile',
        loadComponent: () => import('./pages/main/profile.page').then((m) => m.ProfilePage),
      },
    ],
  },
  {
    path: 'orders/:orderId',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/orders/order-detail.page').then((m) => m.OrderDetailPage),
  },
  {
    path: 'menu/new',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/menu/add-menu-item.page').then((m) => m.AddMenuItemPage),
  },
  {
    path: 'menu/:menuItemId/edit',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/menu/edit-menu-item.page').then((m) => m.EditMenuItemPage),
  },
  {
    path: 'profile/personal-details',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/profile/personal-details.page').then((m) => m.PersonalDetailsPage),
  },
  {
    path: 'profile/kitchen-details',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/profile/kitchen-details.page').then((m) => m.KitchenDetailsPage),
  },
  {
    path: 'insights/earnings',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/profile/earnings.page').then((m) => m.EarningsPage),
  },
  {
    path: 'insights/prep-plan',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/profile/prep-plan.page').then((m) => m.PrepPlanPage),
  },
  {
    path: 'capacity',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/profile/capacity.page').then((m) => m.CapacityPage),
  },
  {
    path: '**',
    redirectTo: 'onboarding/1',
  },
];
