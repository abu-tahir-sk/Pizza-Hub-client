"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Award, MessageSquare, Pizza, ShieldCheck, Star } from "lucide-react";
import type { Review } from "@/types";
import { fetchVendorReviews } from "@/lib/api";
import { PageHeading, StatCard } from "@/components/dashboard/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn, formatDate } from "@/lib/utils";

type RatingFilter = "all" | "5" | "4" | "3" | "2" | "1";

export default function VendorReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [distribution, setDistribution] = useState<Record<number, number>>({
    5: 0,
    4: 0,
    3: 0,
    2: 0,
    1: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<RatingFilter>("all");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchVendorReviews();
      setReviews(data.reviews);
      setAverageRating(data.averageRating);
      setTotalReviews(data.totalReviews);
      setDistribution(data.distribution);
      setError(null);
    } catch {
      setError("Could not load customer reviews right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const fiveStarCount = distribution[5] || 0;
  const uniqueItemsCount = new Set(
    reviews
      .map((r) => (typeof r.itemId === "object" && r.itemId ? r.itemId._id : r.itemId))
      .filter(Boolean)
  ).size;

  const visible =
    filter === "all"
      ? reviews
      : reviews.filter((r) => Math.round(r.rating) === Number(filter));

  return (
    <div className="space-y-6">
      <PageHeading
        title="Customer Reviews"
        description="Verified feedback and ratings from customers whose orders you have accepted."
      />

      {error ? (
        <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={() => void load()}>
            Retry
          </Button>
        </div>
      ) : null}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Average Rating"
            value={totalReviews > 0 ? `${averageRating.toFixed(1)} / 5` : "0.0 / 5"}
            icon={Star}
            tone="warning"
          />
          <StatCard
            label="Verified Reviews"
            value={totalReviews}
            icon={MessageSquare}
            tone="default"
          />
          <StatCard
            label="5-Star Reviews"
            value={fiveStarCount}
            icon={Award}
            tone="success"
          />
          <StatCard
            label="Items Reviewed"
            value={uniqueItemsCount}
            icon={Pizza}
            tone="info"
          />
        </div>
      )}

      {/* Rating Breakdown */}
      {!loading && totalReviews > 0 && (
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-base text-foreground">Rating Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = distribution[star] || 0;
              const pct = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
              return (
                <div key={star} className="flex items-center gap-3 text-xs">
                  <span className="flex w-12 items-center gap-1 font-semibold text-foreground">
                    {star} <Star className="size-3.5 fill-amber-400 text-amber-400" />
                  </span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-amber-400 transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-16 text-right text-muted-foreground">
                    {count} ({pct}%)
                  </span>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      <Tabs value={filter} onValueChange={(v) => setFilter(v as RatingFilter)}>
        <TabsList className="flex-wrap">
          <TabsTrigger value="all">All ({reviews.length})</TabsTrigger>
          {(["5", "4", "3", "2", "1"] as const).map((s) => (
            <TabsTrigger key={s} value={s}>
              {s} Stars ({distribution[Number(s)] || 0})
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-xl" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <Card className="border-dashed border-border bg-card">
          <CardContent className="py-16 text-center text-sm text-muted-foreground">
            {totalReviews === 0
              ? "No verified customer reviews yet. Accepted orders unlock customer reviews on your menu items."
              : `No ${filter}-star reviews found.`}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {visible.map((rev) => {
            const item = typeof rev.itemId === "object" ? rev.itemId : null;
            const customer = typeof rev.customerId === "object" ? rev.customerId : null;

            return (
              <Card key={rev._id} className="border-border bg-card">
                <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start">
                  <div className="relative size-16 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                    {item?.images?.[0] ? (
                      <Image
                        src={item.images[0]}
                        alt={item.itemName || "Menu item"}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    ) : (
                      <Pizza className="m-auto size-7 text-muted-foreground" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        {item?._id ? (
                          <Link
                            href={`/menu/${item._id}`}
                            className="font-bold text-foreground hover:text-[#f43f5e] transition-colors"
                          >
                            {item.itemName}
                          </Link>
                        ) : (
                          <span className="font-bold text-foreground">Menu Item</span>
                        )}
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">
                            {customer?.name ?? "Customer"}
                          </span>
                          {rev.verifiedPurchase && (
                            <Badge
                              variant="outline"
                              className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 gap-1 text-[10px] font-bold px-2 py-0"
                            >
                              <ShieldCheck className="size-3" />
                              Verified Buyer
                            </Badge>
                          )}
                          <span>· {formatDate(rev.createdAt)}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-0.5 text-amber-400">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={cn(
                              "size-4",
                              i < rev.rating
                                ? "fill-amber-400 text-amber-400"
                                : "text-muted-foreground/30"
                            )}
                          />
                        ))}
                      </div>
                    </div>

                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {rev.comment}
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
