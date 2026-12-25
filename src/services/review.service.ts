import type { Review } from "@/types";
import { apiRequest } from "./http";

export interface ItemReviewsResponse {
  reviews: Review[];
  averageRating: number;
  totalReviews: number;
}

export interface ReviewEligibilityResponse {
  canReview: boolean;
  hasAcceptedOrder: boolean;
  alreadyReviewed: boolean;
}

export interface CreateReviewResponse {
  review: Review;
  averageRating: number;
  totalReviews: number;
}

export interface VendorReviewsResponse {
  reviews: Review[];
  averageRating: number;
  totalReviews: number;
  distribution: Record<number, number>;
}

export async function fetchItemReviews(itemId: string): Promise<ItemReviewsResponse> {
  const res = await apiRequest<ItemReviewsResponse>(`/api/reviews/item/${itemId}`);
  return res.data ?? { reviews: [], averageRating: 0, totalReviews: 0 };
}

export async function checkReviewEligibility(itemId: string): Promise<ReviewEligibilityResponse> {
  const res = await apiRequest<ReviewEligibilityResponse>(
    `/api/reviews/item/${itemId}/eligibility`
  );
  return (
    res.data ?? {
      canReview: false,
      hasAcceptedOrder: false,
      alreadyReviewed: false,
    }
  );
}

export async function createReview(data: {
  itemId: string;
  rating: number;
  comment: string;
}): Promise<CreateReviewResponse> {
  const res = await apiRequest<CreateReviewResponse>("/api/reviews", {
    method: "POST",
    body: JSON.stringify(data),
  });
  return res.data!;
}

export async function deleteReview(reviewId: string): Promise<{
  deletedId: string;
  rating: number;
  ratingCount: number;
}> {
  const res = await apiRequest<{
    deletedId: string;
    rating: number;
    ratingCount: number;
  }>(`/api/reviews/${reviewId}`, {
    method: "DELETE",
  });
  return res.data!;
}

export async function fetchVendorReviews(): Promise<VendorReviewsResponse> {
  const res = await apiRequest<VendorReviewsResponse>("/api/reviews/vendor");
  return (
    res.data ?? {
      reviews: [],
      averageRating: 0,
      totalReviews: 0,
      distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    }
  );
}
