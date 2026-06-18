const { env } = require('../config/env');
const models = require('../db/models');
const { sessionOptions } = require('./session');

const NAV = {
  PEOPLE: { name: 'People', icon: 'User' },
  CATALOG: { name: 'Catalog', icon: 'BookOpen' },
  OPERATIONS: { name: 'Operations', icon: 'Activity' },
  FINANCE: { name: 'Finance', icon: 'DollarSign' },
  SYSTEM: { name: 'System', icon: 'Settings' },
};

const USER_ROLES = ['consumer', 'chef'];
const ORDER_STATUSES = [
  'pending',
  'confirmed',
  'preparing',
  'out_for_delivery',
  'delivered',
  'cancelled',
];
const COD_STATUSES = ['pending_collection', 'collected', 'reconciled'];
const AUTH_TOKEN_TYPES = ['refresh', 'email_verification', 'password_reset'];

const hidden = (description) => ({ isVisible: false, description });

const enumProp = (values) => ({
  availableValues: values.map((v) => ({ value: v, label: v.replace(/_/g, ' ') })),
});

function buildResourceConfig(Model) {
  const id = Model.tableName;

  switch (id) {
    case 'users':
      return {
        resource: Model,
        options: {
          navigation: NAV.PEOPLE,
          listProperties: ['email', 'role', 'is_active', 'email_verified_at', 'created_at'],
          showProperties: [
            'id',
            'email',
            'role',
            'phone_number',
            'is_active',
            'email_verified_at',
            'created_at',
            'updated_at',
          ],
          editProperties: ['email', 'role', 'phone_number', 'is_active', 'email_verified_at'],
          filterProperties: ['email', 'role', 'is_active', 'email_verified_at', 'created_at'],
          properties: {
            password_hash: hidden('Never displayed for security'),
            role: enumProp(USER_ROLES),
          },
          sort: { sortBy: 'created_at', direction: 'desc' },
        },
      };

    case 'consumer_profiles':
      return {
        resource: Model,
        options: {
          navigation: NAV.PEOPLE,
          listProperties: ['display_name', 'user_id', 'created_at'],
          showProperties: [
            'id',
            'user_id',
            'display_name',
            'preferred_cuisine_tags',
            'dietary_tags',
            'created_at',
          ],
          editProperties: ['display_name', 'preferred_cuisine_tags', 'dietary_tags'],
          sort: { sortBy: 'created_at', direction: 'desc' },
        },
      };

    case 'consumer_addresses':
      return {
        resource: Model,
        options: {
          navigation: NAV.PEOPLE,
          listProperties: ['label', 'city', 'governorate', 'recipient_name', 'created_at'],
          properties: {
            location_point: hidden('Stored as PostGIS geometry'),
          },
          sort: { sortBy: 'created_at', direction: 'desc' },
        },
      };

    case 'chef_profiles':
      return {
        resource: Model,
        options: {
          navigation: NAV.PEOPLE,
          listProperties: ['display_name', 'is_accepting_orders', 'created_at'],
          showProperties: [
            'id',
            'user_id',
            'display_name',
            'bio',
            'specialty_tags',
            'is_accepting_orders',
            'created_at',
          ],
          editProperties: ['display_name', 'bio', 'specialty_tags', 'is_accepting_orders'],
          sort: { sortBy: 'created_at', direction: 'desc' },
        },
      };

    case 'kitchens':
      return {
        resource: Model,
        options: {
          navigation: NAV.CATALOG,
          listProperties: [
            'name',
            'slug',
            'is_active',
            'delivery_radius_km',
            'minimum_order_amount',
            'created_at',
          ],
          showProperties: [
            'id',
            'chef_profile_id',
            'name',
            'slug',
            'description',
            'delivery_radius_km',
            'minimum_order_amount',
            'is_active',
            'created_at',
            'updated_at',
          ],
          editProperties: [
            'name',
            'slug',
            'description',
            'delivery_radius_km',
            'minimum_order_amount',
            'is_active',
          ],
          properties: {
            location_point: hidden('Stored as PostGIS geometry'),
            description: { type: 'textarea' },
          },
          sort: { sortBy: 'created_at', direction: 'desc' },
        },
      };

    case 'menu_categories':
      return {
        resource: Model,
        options: {
          navigation: NAV.CATALOG,
          listProperties: ['name', 'slug', 'sort_order', 'is_active'],
          sort: { sortBy: 'sort_order', direction: 'asc' },
        },
      };

    case 'menu_items':
      return {
        resource: Model,
        options: {
          navigation: NAV.CATALOG,
          listProperties: [
            'name',
            'kitchen_id',
            'menu_category_id',
            'price_amount',
            'is_available',
            'available_quantity',
          ],
          showProperties: [
            'id',
            'kitchen_id',
            'menu_category_id',
            'name',
            'description',
            'price_amount',
            'currency',
            'prep_minutes',
            'is_available',
            'available_quantity',
            'created_at',
            'updated_at',
          ],
          editProperties: [
            'kitchen_id',
            'menu_category_id',
            'name',
            'description',
            'price_amount',
            'currency',
            'prep_minutes',
            'is_available',
            'available_quantity',
          ],
          properties: {
            description: { type: 'textarea' },
          },
          sort: { sortBy: 'name', direction: 'asc' },
        },
      };

    case 'menu_item_ingredients':
      return {
        resource: Model,
        options: {
          navigation: NAV.CATALOG,
          listProperties: ['menu_item_id', 'name', 'is_optional', 'sort_order'],
          sort: { sortBy: 'sort_order', direction: 'asc' },
        },
      };

    case 'chef_capacity_days':
      return {
        resource: Model,
        options: {
          navigation: NAV.OPERATIONS,
          listProperties: [
            'kitchen_id',
            'capacity_date',
            'max_orders',
            'reserved_orders',
            'is_closed',
          ],
          sort: { sortBy: 'capacity_date', direction: 'desc' },
        },
      };

    case 'favorites':
      return {
        resource: Model,
        options: {
          navigation: NAV.OPERATIONS,
          listProperties: ['consumer_user_id', 'kitchen_id', 'created_at'],
          sort: { sortBy: 'created_at', direction: 'desc' },
        },
      };

    case 'orders':
      return {
        resource: Model,
        options: {
          navigation: NAV.OPERATIONS,
          listProperties: [
            'id',
            'status',
            'kitchen_id',
            'consumer_user_id',
            'final_total_amount',
            'placed_at',
            'delivery_date',
          ],
          showProperties: [
            'id',
            'status',
            'cod_settlement_status',
            'kitchen_id',
            'consumer_user_id',
            'consumer_address_id',
            'subtotal_amount',
            'delivery_fee_amount',
            'platform_fee_amount',
            'final_total_amount',
            'currency',
            'delivery_date',
            'placed_at',
            'delivered_at',
            'cancelled_at',
            'cancellation_reason',
          ],
          editProperties: ['status', 'cod_settlement_status', 'cancellation_reason'],
          filterProperties: [
            'status',
            'cod_settlement_status',
            'kitchen_id',
            'consumer_user_id',
            'placed_at',
            'delivery_date',
            'final_total_amount',
          ],
          properties: {
            status: enumProp(ORDER_STATUSES),
            cod_settlement_status: enumProp(COD_STATUSES),
            quote_hash: hidden('Internal pricing quote reference'),
          },
          sort: { sortBy: 'placed_at', direction: 'desc' },
        },
      };

    case 'order_items':
      return {
        resource: Model,
        options: {
          navigation: NAV.OPERATIONS,
          listProperties: [
            'order_id',
            'item_name',
            'quantity',
            'unit_price_amount',
            'line_total_amount',
          ],
          sort: { sortBy: 'created_at', direction: 'desc' },
        },
      };

    case 'order_status_events':
      return {
        resource: Model,
        options: {
          navigation: NAV.OPERATIONS,
          listProperties: ['order_id', 'status', 'actor_role', 'occurred_at'],
          properties: {
            status: enumProp(ORDER_STATUSES),
          },
          sort: { sortBy: 'occurred_at', direction: 'desc' },
        },
      };

    case 'reviews':
      return {
        resource: Model,
        options: {
          navigation: NAV.OPERATIONS,
          listProperties: ['kitchen_id', 'consumer_user_id', 'chef_rating', 'reviewed_at'],
          showProperties: [
            'id',
            'order_id',
            'kitchen_id',
            'consumer_user_id',
            'chef_rating',
            'comment',
            'reviewed_at',
          ],
          editProperties: ['chef_rating', 'comment'],
          properties: {
            comment: { type: 'textarea' },
          },
          sort: { sortBy: 'reviewed_at', direction: 'desc' },
        },
      };

    case 'delivery_fee_tiers':
      return {
        resource: Model,
        options: {
          navigation: NAV.FINANCE,
          listProperties: [
            'sort_order',
            'min_distance_km',
            'max_distance_km',
            'fee_amount',
            'currency',
            'is_active',
          ],
          sort: { sortBy: 'sort_order', direction: 'asc' },
        },
      };

    case 'platform_settings':
      return {
        resource: Model,
        options: {
          navigation: NAV.FINANCE,
          listProperties: ['platform_fee_amount', 'updated_at'],
          editProperties: ['platform_fee_amount'],
        },
      };

    case 'auth_tokens':
      return {
        resource: Model,
        options: {
          navigation: NAV.SYSTEM,
          listProperties: ['user_id', 'token_type', 'expires_at', 'revoked_at', 'last_used_at'],
          actions: {
            new: { isAccessible: false },
            edit: { isAccessible: false },
          },
          properties: {
            token_hash: hidden('Hashed token value'),
            token_type: enumProp(AUTH_TOKEN_TYPES),
          },
          sort: { sortBy: 'created_at', direction: 'desc' },
        },
      };

    case 'idempotency_keys':
      return {
        resource: Model,
        options: {
          navigation: NAV.SYSTEM,
          listProperties: ['consumer_user_id', 'endpoint_name', 'expires_at', 'used_at'],
          actions: {
            new: { isAccessible: false },
            edit: { isAccessible: false },
          },
          properties: {
            request_hash: hidden(),
          },
          sort: { sortBy: 'created_at', direction: 'desc' },
        },
      };

    case 'cart_snapshots':
      return {
        resource: Model,
        options: {
          navigation: NAV.SYSTEM,
          listProperties: ['consumer_user_id', 'kitchen_id', 'subtotal_amount', 'updated_at'],
          actions: {
            new: { isAccessible: false },
            edit: { isAccessible: false },
          },
          sort: { sortBy: 'updated_at', direction: 'desc' },
        },
      };

    default:
      return { resource: Model };
  }
}

function createAdminRouter() {
  const router = require('express').Router();
  let adminRouter = null;
  let initError = null;

  const initPromise = (async () => {
    try {
      const { default: AdminJS, ComponentLoader } = await import('adminjs');
      const AdminJSExpress = await import('@adminjs/express');
      const AdminJSObjection = await import('@adminjs/objection');

      AdminJS.registerAdapter({
        Database: AdminJSObjection.Database,
        Resource: AdminJSObjection.Resource,
      });

      const componentLoader = new ComponentLoader();
      const dashboardComponent = componentLoader.add('Dashboard', './components/Dashboard');

      const adminResources = Object.values(models).map((Model) => buildResourceConfig(Model));

      const adminJs = new AdminJS({
        componentLoader,
        resources: adminResources,
        dashboard: { component: dashboardComponent },
        rootPath: '/admin',
        branding: {
          companyName: 'Khalty Admin',
          withMadeWithLove: false,
          favicon: '/assets/3GPPVEPD293AZGGKDE4E663CQQ.png',
          theme: {
            colors: {
              primary100: '#7028e4',
              primary80: '#8a4ae8',
              primary60: '#a06def',
              primary40: '#c39bf4',
              primary20: '#e0c3fc',
              accent: '#4F46E5',
              love: '#7028e4',
            },
          },
        },
        locale: {
          language: 'en',
          translations: {
            labels: {
              users: 'Users',
              consumer_profiles: 'Consumer Profiles',
              consumer_addresses: 'Consumer Addresses',
              auth_tokens: 'Auth Tokens',
              chef_profiles: 'Chef Profiles',
              kitchens: 'Kitchens',
              menu_categories: 'Menu Categories',
              menu_items: 'Menu Items',
              menu_item_ingredients: 'Menu Item Ingredients',
              chef_capacity_days: 'Chef Capacity Days',
              delivery_fee_tiers: 'Delivery Fee Tiers',
              cart_snapshots: 'Cart Snapshots',
              favorites: 'Favorites',
              idempotency_keys: 'Idempotency Keys',
              orders: 'Orders',
              order_items: 'Order Items',
              order_status_events: 'Order Status Events',
              reviews: 'Reviews',
              platform_settings: 'Platform Settings',
            },
            properties: {
              id: 'ID',
              consumer_profile_id: 'Consumer Profile ID',
              label: 'Label',
              recipient_name: 'Recipient Name',
              address_line_1: 'Address Line 1',
              address_line_2: 'Address Line 2',
              city: 'City',
              governorate: 'Governorate',
              postal_code: 'Postal Code',
              delivery_notes: 'Delivery Notes',
              location_point: 'Location Point',
              platform_fee_amount: 'Platform Fee Amount',
              chef_rating: 'Chef Rating',
              final_total_amount: 'Final Total',
              subtotal_amount: 'Subtotal',
              delivery_fee_amount: 'Delivery Fee',
              platform_fee_amount_order: 'Platform Fee',
              delivery_date: 'Delivery Date',
              placed_at: 'Placed At',
              delivered_at: 'Delivered At',
              cancelled_at: 'Cancelled At',
              is_active: 'Active',
              is_accepting_orders: 'Accepting Orders',
              is_available: 'Available',
              is_closed: 'Closed',
              email_verified_at: 'Email Verified At',
            },
            messages: {
              loginWelcome: 'Welcome to Khalty Admin. Sign in to manage the platform.',
            },
          },
        },
      });

      adminRouter = AdminJSExpress.buildAuthenticatedRouter(
        adminJs,
        {
          authenticate: async (email, password) => {
            if (email === env.adminEmail && password === env.adminPassword) {
              return { email };
            }
            return null;
          },
          cookieName: sessionOptions.name,
          cookiePassword: sessionOptions.secret,
        },
        null,
        sessionOptions
      );
    } catch (error) {
      initError = error;
      console.error('Failed to initialize AdminJS:', error);
    }
  })();

  router.use(async (req, res, next) => {
    try {
      await initPromise;
      if (initError) {
        return next(initError);
      }
      if (adminRouter) {
        return adminRouter(req, res, next);
      }
      res.status(503).send('Admin Panel is initializing. Please try again in a few seconds.');
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createAdminRouter };
