"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  CalendarDays,
  CheckCircle2,
  Loader2,
  PauseCircle,
  PlayCircle,
  Plus,
  Tag,
  Ticket,
  Trash2,
} from "lucide-react";
import type { Coupon, DiscountType } from "@/types";
import {
  createCoupon,
  deleteCoupon,
  fetchCoupons,
  toggleCouponStatus,
  ApiError,
} from "@/lib/api";
import { PageHeading, StatCard } from "@/components/dashboard/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate, formatPrice } from "@/lib/utils";

export function CouponsManager({ scopeLabel }: { scopeLabel: "vendor" | "admin" }) {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Create form modal state
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<DiscountType>("percentage");
  const [discountValue, setDiscountValue] = useState("20");
  const [minOrderAmount, setMinOrderAmount] = useState("0");
  const [maxDiscountAmount, setMaxDiscountAmount] = useState("");
  const [maxUses, setMaxUses] = useState("100");
  const [expiresAt, setExpiresAt] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().slice(0, 10);
  });
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setCoupons(await fetchCoupons());
      setError(null);
    } catch {
      setError("Could not load promo coupons right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const created = await createCoupon({
        code: code.trim().toUpperCase(),
        discountType,
        discountValue: Number(discountValue),
        minOrderAmount: Number(minOrderAmount) || 0,
        maxDiscountAmount: maxDiscountAmount.trim() ? Number(maxDiscountAmount) : null,
        maxUses: Number(maxUses) || 100,
        expiresAt: new Date(`${expiresAt}T23:59:59.999Z`).toISOString(),
      });
      setCoupons((prev) => [created, ...prev]);
      toast.success(`Promo coupon ${created.code} created!`);
      setCode("");
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not create promo coupon");
    } finally {
      setCreating(false);
    }
  }

  async function handleToggle(coupon: Coupon) {
    setBusyId(coupon._id);
    try {
      const updated = await toggleCouponStatus(coupon._id);
      setCoupons((prev) =>
        prev.map((c) => (c._id === coupon._id ? { ...c, isActive: updated.isActive } : c))
      );
      toast.success(updated.isActive ? `${coupon.code} activated` : `${coupon.code} paused`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not update coupon");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(coupon: Coupon) {
    setBusyId(coupon._id);
    try {
      await deleteCoupon(coupon._id);
      setCoupons((prev) => prev.filter((c) => c._id !== coupon._id));
      toast.success(`Coupon ${coupon.code} deleted`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not delete coupon");
    } finally {
      setBusyId(null);
    }
  }

  const activeCount = coupons.filter(
    (c) => c.isActive && new Date(c.expiresAt).getTime() > Date.now() && c.usedCount < c.maxUses
  ).length;
  const totalRedemptions = coupons.reduce((sum, c) => sum + (c.usedCount || 0), 0);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <PageHeading
        title="Promo Coupons"
        description={
          scopeLabel === "admin"
            ? "Create platform-wide promo codes and manage all restaurant coupons."
            : "Create discount promo codes for your restaurant items to boost customer orders."
        }
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-[#f43f5e] hover:bg-[#e11d48] cursor-pointer">
                <Plus className="size-4 mr-1.5" /> Create Promo Code
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md border-border bg-card text-foreground">
              <DialogHeader>
                <DialogTitle>Create Promo Coupon</DialogTitle>
                <DialogDescription>
                  {scopeLabel === "admin"
                    ? "Platform-wide coupons apply to any approved menu item."
                    : "Store coupons apply to all menu items from your restaurant."}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="couponCode">Promo Code</Label>
                  <Input
                    id="couponCode"
                    required
                    minLength={3}
                    maxLength={32}
                    placeholder="PIZZA20"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    className="uppercase font-mono"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Discount Type</Label>
                    <Select
                      value={discountType}
                      onValueChange={(v) => setDiscountType(v as DiscountType)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="percentage">Percentage (%)</SelectItem>
                        <SelectItem value="fixed">Fixed Amount ($)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="discountVal">
                      {discountType === "percentage" ? "Percent (%)" : "Amount ($)"}
                    </Label>
                    <Input
                      id="discountVal"
                      type="number"
                      required
                      min={1}
                      max={discountType === "percentage" ? 90 : 1000}
                      step="0.01"
                      value={discountValue}
                      onChange={(e) => setDiscountValue(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="minOrder">Min Order ($)</Label>
                    <Input
                      id="minOrder"
                      type="number"
                      min={0}
                      step="0.01"
                      value={minOrderAmount}
                      onChange={(e) => setMinOrderAmount(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="maxDiscount">
                      Max Cap ($) <span className="text-muted-foreground font-normal">(opt)</span>
                    </Label>
                    <Input
                      id="maxDiscount"
                      type="number"
                      min={0}
                      step="0.01"
                      placeholder="No cap"
                      value={maxDiscountAmount}
                      onChange={(e) => setMaxDiscountAmount(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="maxUses">Max Uses</Label>
                    <Input
                      id="maxUses"
                      type="number"
                      required
                      min={1}
                      max={100000}
                      value={maxUses}
                      onChange={(e) => setMaxUses(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="expiresAt">Expiry Date</Label>
                    <Input
                      id="expiresAt"
                      type="date"
                      required
                      min={today}
                      value={expiresAt}
                      onChange={(e) => setExpiresAt(e.target.value)}
                    />
                  </div>
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={creating}
                    className="bg-[#f43f5e] hover:bg-[#e11d48]"
                  >
                    {creating && <Loader2 className="size-4 animate-spin mr-1.5" />}
                    Create Coupon
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {error ? (
        <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={() => void load()}>
            Retry
          </Button>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total Coupons" value={coupons.length} icon={Ticket} />
        <StatCard label="Active Now" value={activeCount} icon={CheckCircle2} tone="success" />
        <StatCard label="Total Redemptions" value={totalRedemptions} icon={Tag} tone="warning" />
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full rounded-xl" />
      ) : coupons.length === 0 ? (
        <Card className="border-dashed border-border bg-card">
          <CardContent className="py-16 text-center text-sm text-muted-foreground">
            No promo coupons created yet. Click &ldquo;Create Promo Code&rdquo; to launch your first
            discount!
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden border-border bg-card">
          <CardHeader className="border-b border-border/60">
            <CardTitle className="text-base text-foreground">All Promo Coupons</CardTitle>
          </CardHeader>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Discount</TableHead>
                  <TableHead>Scope</TableHead>
                  <TableHead>Usage</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {coupons.map((c) => {
                  const expired = new Date(c.expiresAt).getTime() < Date.now();
                  const exhausted = c.usedCount >= c.maxUses;
                  const vendorObj = typeof c.vendorId === "object" && c.vendorId ? c.vendorId : null;
                  const isBusy = busyId === c._id;

                  return (
                    <TableRow key={c._id} className="hover:bg-muted/30">
                      <TableCell>
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2.5 py-1 font-mono text-xs font-extrabold text-foreground">
                          <Tag className="size-3 text-[#f43f5e]" />
                          {c.code}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm font-semibold text-foreground">
                        {c.discountType === "percentage"
                          ? `${c.discountValue}% OFF`
                          : `${formatPrice(c.discountValue)} OFF`}
                        {c.minOrderAmount > 0 && (
                          <p className="text-[11px] font-normal text-muted-foreground">
                            Min {formatPrice(c.minOrderAmount)}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {c.vendorId
                          ? vendorObj?.businessName || vendorObj?.name || "Restaurant"
                          : "Platform-wide"}
                      </TableCell>
                      <TableCell className="text-xs font-medium text-foreground">
                        {c.usedCount} / {c.maxUses}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <CalendarDays className="size-3" />
                          {formatDate(c.expiresAt)}
                        </span>
                      </TableCell>
                      <TableCell>
                        {expired ? (
                          <Badge variant="destructive">Expired</Badge>
                        ) : exhausted ? (
                          <Badge variant="muted">Exhausted</Badge>
                        ) : c.isActive ? (
                          <Badge variant="success">Active</Badge>
                        ) : (
                          <Badge variant="warning">Paused</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isBusy}
                            onClick={() => void handleToggle(c)}
                            className="h-8 px-2.5 text-xs"
                          >
                            {c.isActive ? (
                              <>
                                <PauseCircle className="size-3.5 mr-1" /> Pause
                              </>
                            ) : (
                              <>
                                <PlayCircle className="size-3.5 mr-1" /> Activate
                              </>
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isBusy}
                            onClick={() => void handleDelete(c)}
                            className="h-8 px-2 text-red-600 border-red-500/30 hover:bg-red-500/10"
                            aria-label={`Delete ${c.code}`}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}
    </div>
  );
}
