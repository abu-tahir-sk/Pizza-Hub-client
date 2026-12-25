import type { Coupon, CouponValidationResult, DiscountType } from "@/types";
import { apiRequest } from "./http";

export async function validateCoupon(data: {
  code: string;
  itemId: string;
  quantity: number;
}): Promise<CouponValidationResult> {
  const res = await apiRequest<CouponValidationResult>("/api/coupons/validate", {
    method: "POST",
    body: JSON.stringify(data),
  });
  return res.data!;
}

export async function fetchCoupons(): Promise<Coupon[]> {
  const res = await apiRequest<Coupon[]>("/api/coupons");
  return res.data ?? [];
}

export async function createCoupon(data: {
  code: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number | null;
  maxUses: number;
  expiresAt: string;
}): Promise<Coupon> {
  const res = await apiRequest<Coupon>("/api/coupons", {
    method: "POST",
    body: JSON.stringify(data),
  });
  return res.data!;
}

export async function toggleCouponStatus(id: string): Promise<Coupon> {
  const res = await apiRequest<Coupon>(`/api/coupons/${id}/toggle`, {
    method: "PATCH",
  });
  return res.data!;
}

export async function deleteCoupon(id: string): Promise<void> {
  await apiRequest(`/api/coupons/${id}`, {
    method: "DELETE",
  });
}
