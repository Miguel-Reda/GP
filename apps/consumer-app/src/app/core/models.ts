export interface AuthUser {
  id: string;
  email: string;
  role: 'consumer' | 'chef';
  displayName: string;
  phoneNumber?: string;
  emailVerifiedAt?: string | null;
}

export interface AuthSession {
  tokenType: 'Bearer';
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
  user: AuthUser;
}

export interface ConsumerProfile {
  userId: string;
  displayName: string;
  email: string;
  phoneNumber?: string;
  emailVerifiedAt?: string | null;
}

export interface ConsumerPreferences {
  preferredCuisineTags: string[];
  dietaryTags: string[];
}

export interface Address {
  id: string;
  consumerProfileId?: string;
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
  createdAt?: string;
  updatedAt?: string;
}

export interface KitchenSummary {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  deliveryRadiusKm: number;
  minimumOrderAmount: number;
  isActive: boolean;
  isAcceptingOrders: boolean;
  chefDisplayName?: string;
  chefPhoneNumber?: string | null;
  averageRating?: number;
  reviewCount?: number;
  imageUrl?: string;
  distanceKm?: number;
}

export interface KitchenDetail extends KitchenSummary {
  latitude?: number;
  longitude?: number;
  chef?: {
    displayName: string;
    bio?: string | null;
    phoneNumber?: string | null;
  };
}

export interface FeaturedDish {
  id: string;
  kitchenId: string;
  name: string;
  kitchenName: string;
  description?: string | null;
  priceAmount: number;
  currency: string;
  rating: number;
  imageUrl: string;
  categoryLabel: string;
}

export interface HomeResponse {
  consumerUserId: string;
  preferences: ConsumerPreferences;
  currentLocationLabel: string;
  quickCategories: Array<{ label: string; slug: string; icon: string }>;
  featuredDishes: FeaturedDish[];
  selectedKitchen?: KitchenSummary | null;
  nearbyKitchens: KitchenSummary[];
}

export interface MenuIngredient {
  name: string;
  isOptional: boolean;
  sortOrder: number;
}

export interface MenuItem {
  id: string;
  kitchenId: string;
  menuCategoryId: string;
  name: string;
  description?: string | null;
  priceAmount: number;
  currency: string;
  prepMinutes: number;
  isAvailable: boolean;
  availableQuantity?: number | null;
  ingredients: MenuIngredient[];
  categoryLabel?: string;
  categorySlug?: string;
  imageUrl?: string;
}

export interface MenuSection {
  categoryLabel: string;
  categorySlug: string;
  itemCount: number;
  items: MenuItem[];
}

export interface CartItem {
  menuItemId: string;
  itemName: string;
  unitPriceAmount: number;
  quantity: number;
  note?: string | null;
  imageUrl?: string;
}

export interface Cart {
  id: string;
  consumerUserId: string;
  kitchenId?: string | null;
  kitchenName?: string | null;
  cartVersion: number;
  items: CartItem[];
  subtotalAmount: number;
  currency: string;
}

export interface CartEnvelope {
  cart: Cart | null;
}

export interface PricingQuote {
  quoteHash: string;
  pricingVersion: number;
  orderWindowOpen: boolean;
  canPlaceOrder: boolean;
  subtotalAmount: number;
  deliveryFeeAmount: number;
  platformFeeAmount: number;
  finalTotalAmount: number;
  currency: string;
  distanceKm: number;
  estimatedDeliveryMinutes: number;
  degraded: boolean;
  calculatedAt: string;
  expiresAt: string;
  items: Array<{
    menuItemId: string;
    itemName: string;
    unitPriceAmount: number;
    requestedQuantity: number;
    availableQuantity: number;
    isSoldOut: boolean;
  }>;
}

export interface FavoriteItem {
  id: string;
  kitchenId: string;
  kitchenName: string;
  chefDisplayName: string;
  description?: string;
  imageUrl?: string;
  isFavorite: true;
  createdAt: string;
}

export interface OrderSummary {
  id: string;
  status: string;
  statusTone?: string;
  deliveryDate: string;
  placedAt?: string;
  finalTotalAmount: number;
  currency: string;
  kitchenId: string;
  kitchenName: string;
  chefDisplayName?: string;
  summary?: string;
  imageUrl?: string;
}

export interface OrderStatusEvent {
  id: string;
  status: string;
  actorRole?: string | null;
  note?: string | null;
  occurredAt: string;
}

export interface OrderDetail {
  id: string;
  consumerUserId: string;
  kitchenId: string;
  consumerAddressId: string;
  status: string;
  codSettlementStatus: string;
  subtotalAmount: number;
  deliveryFeeAmount: number;
  platformFeeAmount: number;
  finalTotalAmount: number;
  currency: string;
  deliveryDate: string;
  quoteHash?: string | null;
  placedAt: string;
  deliveredAt?: string | null;
  cancelledAt?: string | null;
  cancellationReason?: string | null;
  paymentMethod?: string;
  kitchenName?: string;
  chefDisplayName?: string;
  chefPhoneNumber?: string | null;
  hasReview?: boolean;
  deliveryAddress?: Address;
  statusEvents?: OrderStatusEvent[];
  items: Array<{
    menuItemId: string;
    itemName: string;
    unitPriceAmount: number;
    quantity: number;
    lineTotalAmount: number;
    note?: string | null;
    imageUrl?: string;
  }>;
}

export interface OrderReviewPayload {
  orderId: string;
  chefRating: number;
  comment?: string;
  feedbackTags: string[];
  itemRatings: Array<{
    menuItemId: string;
    rating: number;
  }>;
}

export interface OrderReview {
  id: string;
  orderId: string;
  consumerUserId: string;
  kitchenId: string;
  chefRating: number;
  comment?: string | null;
  feedbackTags: string[];
  itemRatings: Array<{
    menuItemId: string;
    rating: number;
  }>;
}
