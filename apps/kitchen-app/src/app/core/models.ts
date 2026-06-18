export type UserRole = 'chef' | 'consumer';

export type SessionUser = {
  id: string;
  role: UserRole;
  displayName: string;
  email: string;
  phoneNumber?: string | null;
  emailVerifiedAt?: string | null;
};

export type AuthSession = {
  accessToken: string;
  refreshToken: string;
  user: SessionUser;
};

export type ChefProfile = {
  chefProfileId?: string;
  displayName: string;
  email: string;
  phoneNumber?: string | null;
  bio?: string | null;
  kitchenName?: string | null;
  kitchenDescription?: string | null;
};

export type KitchenProfile = {
  kitchenId?: string;
  id?: string;
  name?: string;
  kitchenName?: string;
  description?: string;
  addressLine1?: string;
  deliveryRadiusKm?: number;
  baseDeliveryFee?: number;
  latitude?: number;
  longitude?: number;
};

export type Address = {
  id?: string;
  addressLine1: string;
  coordinates?: {
    latitude: number;
    longitude: number;
  };
};

export type KitchenDetail = {
  id?: string;
  name: string;
  description?: string | null;
  deliveryRadiusKm: number;
  latitude: number;
  longitude: number;
};

export type DashboardSummary = {
  kitchenId?: string;
  pendingOrdersCount: number;
  confirmedOrdersCount: number;
  preparingOrdersCount: number;
  outForDeliveryOrdersCount: number;
  deliveredOrdersCount: number;
  cancelledOrdersCount: number;
  averageRating: number;
  reviewCount: number;
  todayRevenueAmount: number;
  weekRevenueAmount: number;
  pendingCodAmount: number;
  currency: string;
  generatedAt: string;
  insights?: {
    bestSellerName?: string;
    highestTicketName?: string;
    repeatRatePercent?: number;
  };
  tomorrowSignals?: {
    orders: number;
    portions: number;
    expectedRevenueAmount: number;
  };
};

export type MenuItem = {
  id: string;
  kitchenId?: string;
  menuCategoryId?: string;
  name: string;
  description?: string | null;
  priceAmount: number;
  categorySlug: string;
  categoryName: string;
  imageUrl?: string | null;
  isAvailable: boolean;
  availableQuantity?: number | null;
  prepMinutes?: number;
  ingredients?: Array<{
    name: string;
    isOptional?: boolean;
    sortOrder?: number;
  }>;
  sortOrder?: number;
};

export type MenuCategoryOption = {
  id: string;
  name: string;
  slug: string;
};

export type MenuCategoryGroup = {
  slug: string;
  label: string;
  items: MenuItem[];
};

export type ChefOrdersListItem = {
  id: string;
  consumerName: string;
  consumerPhoneNumber?: string | null;
  status: string;
  deliveryAddressLine1: string;
  deliveryDistanceKm?: number | null;
  itemsSummary: string[];
  items?: Array<{
    menuItemId?: string | null;
    name: string;
    quantity: number;
    note?: string | null;
    imageUrl?: string | null;
  }>;
  note?: string | null;
  totalAmount: number;
  deliveryDate: string;
};

export type OrderTimelineItem = {
  status: string;
  title: string;
  note?: string | null;
  occurredAt?: string | null;
};

export type OrderStatusEvent = {
  id: string;
  status: string;
  actorRole?: string | null;
  note?: string | null;
  occurredAt?: string | null;
};

export type OrderDetail = {
  id: string;
  status: string;
  consumerName: string;
  consumerPhoneNumber?: string | null;
  deliveryAddressLine1: string;
  deliveryDistanceKm?: number | null;
  paymentMethod: string;
  subtotalAmount: number;
  deliveryFeeAmount: number;
  finalTotalAmount: number;
  placedAt?: string | null;
  deliveredAt?: string | null;
  statusEvents?: OrderStatusEvent[];
  deliveryAddress?: {
    id: string;
    label: string;
    recipientName: string;
    addressLine1: string;
    addressLine2?: string | null;
    city: string;
    governorate: string;
    postalCode?: string | null;
    deliveryNotes?: string | null;
    coordinates?: {
      latitude: number;
      longitude: number;
    };
  };
  items: Array<{
    id: string;
    name: string;
    quantity: number;
    totalAmount: number;
    note?: string | null;
    imageUrl?: string | null;
  }>;
  timeline?: OrderTimelineItem[];
};

export type CapacityDay = {
  id: string;
  capacityDate: string;
  maxOrders: number;
  reservedOrders: number;
  isClosed: boolean;
  orderCutoffTime: string;
  perDishLimits: CapacityDishLimit[];
};

export type CapacityDishLimit = {
  menuItemId: string;
  name: string;
  imageUrl?: string | null;
  limit: number;
  placedCount: number;
  isPaused: boolean;
};

export type CapacityResponse = {
  kitchenId: string;
  days: CapacityDay[];
};

export type EarningsDishRow = {
  menuItemId: string;
  name: string;
  placedCount: number;
  deliveredCount: number;
  revenueAmount: number;
  imageUrl?: string | null;
};

export type EarningsSnapshot = {
  period: 'today' | 'week' | 'month';
  netProfitAmount: number;
  grossSalesAmount: number;
  platformFeeAmount: number;
  deliverySupportAmount: number;
  ordersCount: number;
  averageOrderAmount: number;
  currency: string;
  dishes: EarningsDishRow[];
};

export type PrepPlan = {
  forecastDate: string;
  confidenceLabel: string;
  ordersForecast: number;
  ordersPlaced: number;
  portionsForecast: number;
  portionsPlaced: number;
  dishes: Array<{
    menuItemId: string;
    name: string;
    predictedCount: number;
    placedCount: number;
    imageUrl?: string | null;
  }>;
  shoppingList: Array<{
    name: string;
    quantityLabel: string;
  }>;
  shoppingListError?: string;
};

export type DeliveryBoard = {
  nextStopName?: string | null;
  nextStopDistanceKm?: number | null;
  readyCount: number;
  deliveredCount: number;
  orders: ChefOrdersListItem[];
};
