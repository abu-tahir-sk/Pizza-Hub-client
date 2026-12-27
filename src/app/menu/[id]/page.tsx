"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { toast } from "sonner";
import confetti from "canvas-confetti";
import {
  ArrowLeft,
  CheckCircle2,
  Heart,
  Loader2,
  Lock,
  MapPin,
  MessageSquare,
  Minus,
  Pizza,
  Plus,
  Send,
  ShieldCheck,
  Star,
  Store,
  Tag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import type { CouponValidationResult, MenuItem, Review } from "@/types";
import type { AppUser } from "@/lib/types";
import {
  fetchMenuItemById,
  placeOrder,
  fetchItemReviews,
  checkReviewEligibility,
  createReview,
  deleteReview,
  validateCoupon,
  ApiError,
  type ReviewEligibilityResponse,
} from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { useFavorites } from "@/context/favorites-context";
import { AuthGuard } from "@/components/auth/auth-guard";
import { formatPrice, formatDate, cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";

export default function MenuItemPage() {
  return (
    <AuthGuard>
      <ItemDetails />
    </AuthGuard>
  );
}

function ItemDetails() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session } = useSession();
  const user = session?.user as unknown as AppUser | undefined;
  const { isFavorite, toggleFavorite } = useFavorites();

  const [item, setItem] = useState<MenuItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [activeImage, setActiveImage] = useState(0);
  const [deliveryDate, setDeliveryDate] = useState("");
  const [address, setAddress] = useState("");
  const [message, setMessage] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [promoCodeInput, setPromoCodeInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<CouponValidationResult | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [averageRating, setAverageRating] = useState<number>(0);
  const [totalReviews, setTotalReviews] = useState<number>(0);
  const [reviewsLoading, setReviewsLoading] = useState<boolean>(true);
  const [eligibility, setEligibility] = useState<ReviewEligibilityResponse>({
    canReview: false,
    hasAcceptedOrder: false,
    alreadyReviewed: false,
  });
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!item || !newComment.trim()) return;
    setSubmittingReview(true);
    try {
      const res = await createReview({
        itemId: item._id,
        rating: newRating,
        comment: newComment.trim(),
      });
      setReviews((prev) => [res.review, ...prev]);
      setAverageRating(res.averageRating);
      setTotalReviews(res.totalReviews);
      setEligibility({
        canReview: false,
        hasAcceptedOrder: true,
        alreadyReviewed: true,
      });
      setNewComment("");
      setNewRating(5);
      toast.success("Thank you! Your verified review has been published.");
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : "Could not submit your review. Please try again.";
      toast.error(msg);
    } finally {
      setSubmittingReview(false);
    }
  }

  async function handleDeleteReview(reviewId: string) {
    setDeletingReviewId(reviewId);
    try {
      const res = await deleteReview(reviewId);
      setReviews((prev) => prev.filter((r) => r._id !== reviewId));
      setAverageRating(res.rating);
      setTotalReviews(res.ratingCount);
      setEligibility((prev) => ({
        ...prev,
        canReview: prev.hasAcceptedOrder,
        alreadyReviewed: false,
      }));
      toast.success("Review deleted");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not delete review");
    } finally {
      setDeletingReviewId(null);
    }
  }

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setReviewsLoading(true);
      try {
        const [data, revRes] = await Promise.all([
          fetchMenuItemById(params.id),
          fetchItemReviews(params.id).catch(() => ({
            reviews: [],
            averageRating: 0,
            totalReviews: 0,
          })),
        ]);
        if (!cancelled) {
          if (!data || data.status !== "approved") setNotFound(true);
          else setItem(data);
          setReviews(revRes.reviews);
          setAverageRating(revRes.averageRating);
          setTotalReviews(revRes.totalReviews);
        }
      } catch {
        if (!cancelled) setNotFound(true);
      } finally {
        if (!cancelled) {
          setLoading(false);
          setReviewsLoading(false);
        }
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [params.id]);

  useEffect(() => {
    let cancelled = false;
    if (!user?.id || !params.id) return;
    checkReviewEligibility(params.id)
      .then((res) => {
        if (!cancelled) setEligibility(res);
      })
      .catch(() => {
        // ignore eligibility check errors
      });
    return () => {
      cancelled = true;
    };
  }, [params.id, user?.id]);

  async function handleApplyCoupon() {
    if (!item || !promoCodeInput.trim()) return;
    setApplyingCoupon(true);
    try {
      const res = await validateCoupon({
        code: promoCodeInput.trim(),
        itemId: item._id,
        quantity,
      });
      setAppliedCoupon(res);
      toast.success(`Promo code ${res.code} applied! You saved ${formatPrice(res.discountAmount)}`);
    } catch (err) {
      setAppliedCoupon(null);
      toast.error(err instanceof ApiError ? err.message : "Invalid promo code");
    } finally {
      setApplyingCoupon(false);
    }
  }

  async function handleQuantityChange(nextQty: number) {
    setQuantity(nextQty);
    if (appliedCoupon && item) {
      try {
        const res = await validateCoupon({
          code: appliedCoupon.code,
          itemId: item._id,
          quantity: nextQty,
        });
        setAppliedCoupon(res);
      } catch {
        setAppliedCoupon(null);
      }
    }
  }

  async function handleOrder(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!item) return;
    setSubmitting(true);
    try {
      const order = await placeOrder({
        itemId: item._id,
        deliveryDate: new Date(deliveryDate).toISOString(),
        deliveryAddress: address,
        message,
        quantity,
        couponCode: appliedCoupon?.code,
      });

      try {
        confetti({
          particleCount: 85,
          spread: 65,
          origin: { y: 0.65 },
        });
      } catch {
        // ignore
      }
      toast.success("Order placed successfully! Cash on delivery.");
      router.push(`/dashboard/customer/orders?highlight=${order._id}`);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : "Could not place your order. Please try again.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:px-8">
        <Skeleton className="h-96 w-full rounded-xl" />
        <div className="space-y-4">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
    );
  }

  if (notFound || !item) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <div className="mx-auto mb-4 flex size-20 items-center justify-center rounded-full bg-orange-500/10 text-[#f43f5e]">
          <Pizza className="size-10" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-foreground">Menu item not found</h1>
        <p className="mt-2 text-muted-foreground">
          This item may have been removed, rejected, or the link is invalid.
        </p>
        <Button asChild className="mt-6 bg-[#f43f5e] hover:bg-[#e11d48]">
          <Link href="/menu">Back to menu</Link>
        </Button>
      </div>
    );
  }

  const vendor = typeof item.vendorId === "object" && item.vendorId ? item.vendorId : null;
  const vendorName = vendor?.businessName || vendor?.name || "PizzaHub Vendor";
  const isOwner = vendor?._id != null && vendor._id === user?.id;
  const isCustomer = user?.role === "customer";
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Button asChild variant="ghost" className="mb-4 -ml-2 text-muted-foreground hover:text-foreground">
            <Link href="/menu">
              <ArrowLeft className="size-4" /> Back to menu
            </Link>
          </Button>
        </motion.div>

        <div className="grid gap-8 lg:grid-cols-2">
          {/* Gallery */}
          <motion.div
            initial={{ opacity: 0, x: -60 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-3"
          >
            <div className="relative h-80 overflow-hidden rounded-xl border border-border bg-muted dark:bg-stone-800 sm:h-[420px]">
              <Image
                src={item.images[activeImage] ?? item.images[0]}
                alt={item.itemName}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
              {vendor?.subscriptionPlan === "premium" ? (
                <Badge className="absolute left-4 top-4 bg-[#f43f5e] text-white">
                  <Star className="size-3 fill-current" /> Premium Vendor
                </Badge>
              ) : null}

              <button
                type="button"
                onClick={() => toggleFavorite(item._id, item.itemName)}
                aria-label={isFavorite(item._id) ? "Remove from favorites" : "Add to favorites"}
                className={`absolute right-4 top-4 grid size-10 place-items-center rounded-full backdrop-blur transition-all ${
                  isFavorite(item._id)
                    ? "bg-[#f43f5e] text-white shadow"
                    : "bg-background/80 text-foreground border border-border hover:bg-background hover:text-[#f43f5e]"
                }`}
              >
                <Heart className={`size-5 ${isFavorite(item._id) ? "fill-current" : ""}`} />
              </button>
            </div>
            {item.images.length > 1 ? (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {item.images.map((img, index) => (
                  <button
                    key={img}
                    type="button"
                    onClick={() => setActiveImage(index)}
                    className={`relative h-20 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition-colors ${
                      index === activeImage ? "border-[#f43f5e]" : "border-transparent"
                    }`}
                    aria-label={`View image ${index + 1}`}
                  >
                    <Image src={img} alt="" fill sizes="96px" className="object-cover" />
                  </button>
                ))}
              </div>
            ) : null}
          </motion.div>

          {/* Info + order */}
          <motion.div
            initial={{ opacity: 0, x: 60 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-6"
          >
            <div className="space-y-3">
              <Badge variant="secondary">{item.category}</Badge>
              <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                {item.itemName}
              </h1>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Store className="size-4" /> {vendorName}
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="size-4" /> {item.location}
                </span>
              </div>
              <p className="text-3xl font-extrabold text-[#f43f5e]">{formatPrice(item.price)}</p>
              <p className="leading-relaxed text-muted-foreground">{item.description}</p>
            </div>

            <Card className="border-border bg-card">
              <CardContent className="space-y-4 p-6">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="size-5 text-[#f43f5e]" />
                  <h2 className="text-lg font-bold text-foreground">Place your order</h2>
                </div>

                {user?.role === "admin" ? (
                  <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-4 text-sm text-amber-800 dark:text-amber-300">
                    Admin accounts cannot place customer orders.
                  </div>
                ) : isOwner ? (
                  <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-4 text-sm text-amber-800 dark:text-amber-300">
                    This is your own menu item — vendors cannot order their own items.
                  </div>
                ) : (
                  <form onSubmit={handleOrder} className="space-y-4">
                    {/* Quantity Picker */}
                    <div className="space-y-1.5">
                      <Label className="text-sm font-semibold">Quantity</Label>
                      <div className="flex items-center gap-3">
                        <div className="flex items-center rounded-lg border border-border bg-card">
                          <button
                            type="button"
                            onClick={() => void handleQuantityChange(Math.max(1, quantity - 1))}
                            disabled={quantity <= 1}
                            className="grid size-10 place-items-center rounded-l-lg hover:bg-muted disabled:opacity-40 transition-colors"
                          >
                            <Minus className="size-4" />
                          </button>
                          <span className="w-12 text-center text-base font-bold text-foreground">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleQuantityChange(Math.min(10, quantity + 1))}
                            disabled={quantity >= 10}
                            className="grid size-10 place-items-center rounded-r-lg hover:bg-muted disabled:opacity-40 transition-colors"
                          >
                            <Plus className="size-4" />
                          </button>
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {formatPrice(item.price)} each
                        </span>
                      </div>
                    </div>

                    {/* Delivery Date */}
                    <div className="space-y-1.5">
                      <Label htmlFor="deliveryDate">Delivery Date</Label>
                      <Input
                        id="deliveryDate"
                        type="date"
                        min={today}
                        required
                        value={deliveryDate}
                        onChange={(e) => setDeliveryDate(e.target.value)}
                        className="h-11"
                      />
                    </div>

                    {/* Delivery Address */}
                    <div className="space-y-1.5">
                      <Label htmlFor="address">Delivery Address</Label>
                      <Input
                        id="address"
                        required
                        minLength={5}
                        placeholder="House 12, Road 4, Gulshan, Dhaka"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="h-11"
                      />
                    </div>

                    {/* Additional Message / Special Instructions */}
                    <div className="space-y-1.5">
                      <Label htmlFor="message">
                        Additional Message / Special Instructions <span className="font-normal text-muted-foreground">(optional)</span>
                      </Label>
                      <Textarea
                        id="message"
                        placeholder="Extra cheese, no olives, ring the bell twice…"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        maxLength={500}
                        rows={2}
                      />
                    </div>

                    {/* Promo Code */}
                    <div className="space-y-1.5">
                      <Label htmlFor="promoCode">
                        Promo Code <span className="font-normal text-muted-foreground">(optional)</span>
                      </Label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Tag className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                          <Input
                            id="promoCode"
                            placeholder="e.g. PIZZA20"
                            value={promoCodeInput}
                            disabled={Boolean(appliedCoupon)}
                            onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                            className="h-10 pl-9 uppercase font-mono"
                          />
                        </div>
                        {appliedCoupon ? (
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                              setAppliedCoupon(null);
                              setPromoCodeInput("");
                            }}
                            className="h-10 border-red-500/30 text-red-600 hover:bg-red-500/10"
                          >
                            <X className="size-4 mr-1" /> Remove
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="secondary"
                            disabled={applyingCoupon || !promoCodeInput.trim()}
                            onClick={() => void handleApplyCoupon()}
                            className="h-10 font-semibold"
                          >
                            {applyingCoupon ? (
                              <Loader2 className="size-4 animate-spin" />
                            ) : (
                              "Apply"
                            )}
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* Price Summary Breakdown */}
                    <div className="space-y-1.5 rounded-lg border border-border bg-muted/40 p-3.5 text-sm">
                      <div className="flex items-center justify-between text-muted-foreground">
                        <span>Subtotal ({quantity}x)</span>
                        <span>{formatPrice(item.price * quantity)}</span>
                      </div>
                      {appliedCoupon && (
                        <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                          <span>
                            Discount ({appliedCoupon.code} ·{" "}
                            {appliedCoupon.discountType === "percentage"
                              ? `${appliedCoupon.discountValue}%`
                              : formatPrice(appliedCoupon.discountValue)}
                            )
                          </span>
                          <span>-{formatPrice(appliedCoupon.discountAmount)}</span>
                        </div>
                      )}
                      <div className="flex items-center justify-between border-t border-border pt-1.5 font-extrabold text-foreground">
                        <span>Final Total</span>
                        <span className="text-[#f43f5e]">
                          {formatPrice(
                            appliedCoupon ? appliedCoupon.finalTotal : item.price * quantity
                          )}
                        </span>
                      </div>
                    </div>

                    {/* Order Button (Cash on Delivery / Order Confirmation) */}
                    <Button
                      type="submit"
                      disabled={submitting}
                      className="h-12 w-full bg-[#f43f5e] text-base hover:bg-[#e11d48] shadow-sm font-bold cursor-pointer"
                    >
                      {submitting ? (
                        <Loader2 className="size-5 animate-spin mr-2" />
                      ) : (
                        <Truck className="size-5 mr-2" />
                      )}
                      {submitting
                        ? "Processing…"
                        : `Place Order (${formatPrice(
                            appliedCoupon ? appliedCoupon.finalTotal : item.price * quantity
                          )})`}
                    </Button>

                    <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground text-center">
                      <ShieldCheck className="size-3.5 text-emerald-600 shrink-0" />
                      No prepayment required — pay cash upon arrival.
                    </p>
                  </form>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* ─── Verified Customer Reviews & Ratings ─── */}
        <section className="mt-14 space-y-6 border-t border-border pt-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Star className="size-5 fill-amber-400 text-amber-500" />
                <h2 className="text-2xl font-bold tracking-tight text-foreground">
                  Verified Reviews &amp; Ratings
                </h2>
              </div>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Authentic feedback from customers with an accepted order for this item.
              </p>
            </div>
            <div className="flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3.5 py-1 text-xs font-semibold text-amber-800 dark:border-amber-700/40 dark:bg-amber-950/40 dark:text-amber-300">
              <Star className="size-3.5 fill-current text-amber-500" />
              {totalReviews > 0
                ? `${averageRating.toFixed(1)} · ${totalReviews} Verified ${totalReviews === 1 ? "Review" : "Reviews"}`
                : "No reviews yet"}
            </div>
          </div>

          <div className="grid gap-8 lg:grid-cols-12">
            {/* Reviews List */}
            <motion.div
              initial={{ opacity: 0, x: -60 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-4 lg:col-span-7"
            >
              {reviewsLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-28 w-full rounded-xl" />
                  <Skeleton className="h-28 w-full rounded-xl" />
                </div>
              ) : reviews.length === 0 ? (
                <Card className="border-dashed border-border bg-card">
                  <CardContent className="py-12 text-center">
                    <Star className="mx-auto mb-2 size-8 text-muted-foreground/40" />
                    <p className="font-semibold text-foreground">No verified reviews yet</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Order this item and once accepted by the vendor, you can be the first to review it!
                    </p>
                  </CardContent>
                </Card>
              ) : (
                reviews.map((rev) => {
                  const reviewer =
                    typeof rev.customerId === "object" && rev.customerId ? rev.customerId : null;
                  const reviewerName = reviewer?.name || "Verified Customer";
                  const reviewerId = reviewer?._id ?? (typeof rev.customerId === "string" ? rev.customerId : "");
                  const isMine = Boolean(user?.id && reviewerId === user.id);

                  return (
                    <Card key={rev._id} className="border-border bg-card">
                      <CardContent className="space-y-2.5 p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-orange-100 text-xs font-bold text-[#f43f5e] dark:bg-stone-800 dark:text-orange-400">
                              {reviewerName.slice(0, 2).toUpperCase()}
                            </span>
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-sm font-bold text-foreground">{reviewerName}</p>
                                {rev.verifiedPurchase && (
                                  <Badge
                                    variant="outline"
                                    className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 gap-1 text-[10px] font-bold px-2 py-0"
                                  >
                                    <ShieldCheck className="size-3" />
                                    Verified Buyer
                                  </Badge>
                                )}
                              </div>
                              <p className="text-[11px] text-muted-foreground">
                                {formatDate(rev.createdAt)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <div className="flex text-amber-400">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                  key={i}
                                  className={cn(
                                    "size-3.5",
                                    i < rev.rating
                                      ? "fill-amber-400 text-amber-400"
                                      : "text-muted-foreground/30"
                                  )}
                                />
                              ))}
                            </div>
                            {isMine && (
                              <button
                                type="button"
                                onClick={() => void handleDeleteReview(rev._id)}
                                disabled={deletingReviewId === rev._id}
                                aria-label="Delete your review"
                                className="rounded p-1 text-muted-foreground hover:bg-red-500/10 hover:text-red-500 transition-colors"
                              >
                                {deletingReviewId === rev._id ? (
                                  <Loader2 className="size-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="size-3.5" />
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-sm leading-relaxed text-muted-foreground">
                          {rev.comment}
                        </p>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </motion.div>

            {/* Leave a review form */}
            <motion.div
              initial={{ opacity: 0, x: 60 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-5"
            >
              <Card className="border-border bg-card">
                <CardContent className="space-y-4 p-6">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="size-4 text-[#f43f5e]" />
                    <h3 className="font-bold text-foreground">Leave a Verified Review</h3>
                  </div>

                  {isOwner ? (
                    <div className="rounded-lg border border-border bg-muted/50 p-4 text-xs text-muted-foreground flex items-start gap-2.5">
                      <Lock className="size-4 shrink-0 mt-0.5 text-amber-500" />
                      <p>Vendors cannot submit reviews on their own menu items.</p>
                    </div>
                  ) : eligibility.alreadyReviewed ? (
                    <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-700 dark:text-emerald-300 flex items-start gap-2.5">
                      <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
                      <p>
                        Thank you! You have already submitted a verified review for this item.
                      </p>
                    </div>
                  ) : !eligibility.hasAcceptedOrder ? (
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
                      <ShieldCheck className="size-4 shrink-0 mt-0.5" />
                      <p>
                        Only customers with an <span className="font-bold">accepted order</span> for
                        this item can submit a Verified Buyer review. Place an order above to share
                        your feedback once accepted!
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleReviewSubmit} className="space-y-3.5">
                      <div className="space-y-1">
                        <Label className="text-xs">Your Rating</Label>
                        <div className="flex gap-1.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => setNewRating(s)}
                              className="p-1 text-amber-400 hover:scale-110 transition-transform"
                            >
                              <Star
                                className={`size-6 ${
                                  s <= newRating
                                    ? "fill-amber-400 text-amber-400"
                                    : "text-stone-300 dark:text-stone-600"
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <Label htmlFor="reviewText" className="text-xs">
                          Your Experience
                        </Label>
                        <Textarea
                          id="reviewText"
                          required
                          minLength={3}
                          maxLength={1000}
                          rows={3}
                          placeholder="Tell others about the crust, sauce, freshness and delivery speed…"
                          value={newComment}
                          onChange={(e) => setNewComment(e.target.value)}
                        />
                      </div>

                      <Button
                        type="submit"
                        size="sm"
                        disabled={submittingReview}
                        className="bg-[#f43f5e] hover:bg-[#e11d48] cursor-pointer"
                      >
                        {submittingReview ? (
                          <Loader2 className="size-3.5 animate-spin mr-1.5" />
                        ) : (
                          <Send className="size-3.5 mr-1.5" />
                        )}
                        {submittingReview ? "Submitting…" : "Submit Verified Review"}
                      </Button>
                    </form>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </section>
      </div>
    </div>
  );
}
