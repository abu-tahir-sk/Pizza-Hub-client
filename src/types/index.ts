export type UserRole = "customer" | "vendor" | "admin";
export type SubscriptionPlan = "free" | "premium";

export interface User {
  id: string;
  _id?: string;
  name: string;
  email: string;
  image?: string | null;
  role: UserRole;
  isBlocked?: boolean;
  businessName?: string;
  subscriptionPlan?: SubscriptionPlan;
  subscriptionExpiresAt?: string | null;
  createdAt?: string;
}

export type MenuCategory =
  | "Classic Pizzas"
  | "Vegetarian Pizzas"
  | "Meat Lovers"
  | "Specialty / Gourmet Pizzas"
  | "Sides & Appetizers"
  | "Beverages & Desserts";

export const MENU_CATEGORIES: MenuCategory[] = [
  "Classic Pizzas",
  "Vegetarian Pizzas",
  "Meat Lovers",
  "Specialty / Gourmet Pizzas",
  "Sides & Appetizers",
  "Beverages & Desserts",
];

export type MenuItemStatus = "pending" | "approved" | "rejected" | "inactive";

export interface MenuItem {
  _id: string;
  id?: string;
  vendorId: string | {
    _id: string;
    name: string;
    businessName?: string;
    image?: string;
    subscriptionPlan?: SubscriptionPlan;
  };
  itemName: string;
  category: MenuCategory;
  description: string;
  price: number;
  location: string;
  images: string[];
  status: MenuItemStatus;
  rejectionReason?: string | null;
  rating?: number;
  ratingCount?: number;
  createdAt: string;
  updatedAt?: string;
}

export type OrderStatus = "pending" | "accepted" | "rejected" | "cancelled";
export type PaymentMethod = "cod" | "stripe";
export type PaymentStatus = "unpaid" | "paid" | "refunded";

export interface Order {
  _id: string;
  id?: string;
  itemId: MenuItem | string;
  vendorId: User | string;
  customerId: User | string;
  quantity?: number;
  subtotalAmount?: number;
  discountAmount?: number;
  couponCode?: string | null;
  totalAmount?: number;
  paymentMethod?: PaymentMethod;
  paymentStatus?: PaymentStatus;
  stripeSessionId?: string;
  deliveryDate: string;
  deliveryAddress: string;
  message?: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt?: string;
}

export interface Transaction {
  _id: string;
  id?: string;
  vendorId: User | string;
  plan: SubscriptionPlan;
  amount: number;
  currency: string;
  stripeSessionId: string;
  stripeSubscriptionId?: string;
  status: "pending" | "paid" | "failed" | "expired";
  createdAt: string;
}

export interface Review {
  _id: string;
  id?: string;
  itemId:
    | string
    | {
        _id: string;
        itemName: string;
        images?: string[];
        category?: string;
        price?: number;
      };
  vendorId: string;
  customerId:
    | string
    | {
        _id: string;
        name: string;
        image?: string | null;
        email?: string;
      };
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
  updatedAt?: string;
}

export type DiscountType = "percentage" | "fixed";

export interface Coupon {
  _id: string;
  code: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount?: number | null;
  maxUses: number;
  usedCount: number;
  expiresAt: string;
  isActive: boolean;
  vendorId?: string | { _id: string; name: string; businessName?: string } | null;
  createdBy?: string | { _id: string; name: string; role?: string };
  createdAt: string;
}

export interface CouponValidationResult {
  code: string;
  discountType: DiscountType;
  discountValue: number;
  subtotal: number;
  discountAmount: number;
  finalTotal: number;
}

export type NotificationType =
  | "order_placed"
  | "order_accepted"
  | "order_rejected"
  | "order_cancelled"
  | "system";

export interface AppNotification {
  _id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  link: string;
  isRead: boolean;
  createdAt: string;
}

