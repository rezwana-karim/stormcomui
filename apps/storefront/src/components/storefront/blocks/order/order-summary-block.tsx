"use client";
/**
 * Order Summary Block
 *
 * Ported from tailwind-css-prebuild-ui-themes ecommerce/order-summaries.
 * Three variants:
 *  – simple          : flat list + totals
 *  – with-image      : items with product images
 *  – two-column      : order items + totals side-by-side (wider screens)
 *
 * All colours use CSS theme variables.
 */

import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, Package } from "lucide-react";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { CartItem } from "../types";

// ─── Types ─────────────────────────────────────────────────────────────

export interface OrderLine {
  id: string;
  name: string;
  description?: string;
  quantity: number;
  price: string;
  imageSrc?: string;
  imageAlt?: string;
  href?: string;
  status?: "processing" | "shipped" | "delivered" | "cancelled";
}

export interface OrderSummaryBlockProps {
  orderNumber?: string;
  orderDate?: string;
  items: OrderLine[];
  subtotal: string;
  discount?: string;
  shipping?: string;
  tax?: string;
  total: string;
  paymentMethod?: string;
  shippingAddress?: {
    name: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    zip: string;
    country: string;
  };
  variant?: "simple" | "with-image" | "two-column";
  continueShoppingHref?: string;
  trackOrderHref?: string;
}

// ─── Totals block ─────────────────────────────────────────────────────

function TotalsBlock({
  subtotal,
  discount,
  shipping,
  tax,
  total,
  paymentMethod,
}: Pick<OrderSummaryBlockProps, "subtotal" | "discount" | "shipping" | "tax" | "total" | "paymentMethod">) {
  const rows: Array<{ label: string; value: string; highlight?: boolean }> = [
    { label: "Subtotal", value: subtotal },
  ];
  if (discount) rows.push({ label: "Discount", value: `-${discount}` });
  if (shipping) rows.push({ label: "Shipping", value: shipping });
  if (tax)      rows.push({ label: "Tax", value: tax });

  return (
    <div className="space-y-3">
      {rows.map((row) => (
        <div key={row.label} className="flex justify-between text-sm">
          <span className="text-muted-foreground">{row.label}</span>
          <span
            className={cn(
              "font-medium",
              row.label === "Discount" ? "text-green-600" : "text-foreground",
            )}
          >
            {row.value}
          </span>
        </div>
      ))}
      <Separator />
      <div className="flex justify-between font-semibold text-base">
        <span className="text-foreground">Total</span>
        <span className="text-foreground">{total}</span>
      </div>
      {paymentMethod && (
        <p className="text-xs text-muted-foreground pt-1">
          Paid via {paymentMethod}
        </p>
      )}
    </div>
  );
}

// ─── Status badge ─────────────────────────────────────────────────────

function StatusBadge({ status }: { status: OrderLine["status"] }) {
  if (!status) return null;
  const map = {
    processing: { label: "Processing", className: "bg-yellow-100 text-yellow-800 border-yellow-200" },
    shipped:    { label: "Shipped",    className: "bg-blue-100 text-blue-800 border-blue-200"   },
    delivered:  { label: "Delivered",  className: "bg-green-100 text-green-800 border-green-200" },
    cancelled:  { label: "Cancelled",  className: "bg-red-100 text-red-800 border-red-200"     },
  };
  const { label, className } = map[status];
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium", className)}>
      {label}
    </span>
  );
}

// ─── Simple order line ────────────────────────────────────────────────

function SimpleOrderLine({ item }: { item: OrderLine }) {
  return (
    <div className="flex justify-between gap-4 py-4 border-b border-border last:border-0">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground truncate">{item.name}</p>
        {item.description && (
          <p className="text-xs text-muted-foreground">{item.description}</p>
        )}
        <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
      </div>
      <div className="flex flex-col items-end gap-1 shrink-0">
        <p className="text-sm font-medium text-foreground">{item.price}</p>
        {item.status && <StatusBadge status={item.status} />}
      </div>
    </div>
  );
}

// ─── Image order line ─────────────────────────────────────────────────

function ImageOrderLine({ item }: { item: OrderLine }) {
  const content = (
    <div className="flex gap-4 py-4 border-b border-border last:border-0">
      <div className="relative size-20 rounded-lg overflow-hidden bg-muted shrink-0 border border-border">
        {item.imageSrc ? (
          <Image
            src={item.imageSrc}
            alt={item.imageAlt ?? item.name}
            fill
            className="object-cover"
            unoptimized
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <Package className="size-6" aria-hidden="true" />
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground truncate">{item.name}</p>
        {item.description && (
          <p className="text-xs text-muted-foreground mt-0.5">{item.description}</p>
        )}
        <p className="text-xs text-muted-foreground mt-1">Qty: {item.quantity}</p>
        {item.status && (
          <div className="mt-2">
            <StatusBadge status={item.status} />
          </div>
        )}
      </div>
      <div className="shrink-0 text-right">
        <p className="text-sm font-semibold text-foreground">{item.price}</p>
      </div>
    </div>
  );

  return item.href ? <Link href={item.href}>{content}</Link> : content;
}

// ═══════════════════════════════════════════════════════════════════════
// OrderSummaryBlock
// ═══════════════════════════════════════════════════════════════════════

/**
 * OrderSummaryBlock
 *
 * Post-checkout order confirmation / order details display.
 *
 * @example
 * <OrderSummaryBlock
 *   variant="with-image"
 *   orderNumber="ORD-12345"
 *   items={orderItems}
 *   subtotal="$120.00"
 *   total="$130.00"
 *   shipping="$10.00"
 *   continueShoppingHref="/store/my-store"
 * />
 */
export function OrderSummaryBlock({
  orderNumber,
  orderDate,
  items,
  subtotal,
  discount,
  shipping,
  tax,
  total,
  paymentMethod,
  shippingAddress,
  variant = "with-image",
  continueShoppingHref,
  trackOrderHref,
}: OrderSummaryBlockProps) {
  const renderItems = (LineComp: typeof SimpleOrderLine | typeof ImageOrderLine) =>
    items.map((item) => <LineComp key={item.id} item={item} />);

  return (
    <div className="bg-background">
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Confirmation header */}
        {orderNumber && (
          <div className="flex items-start justify-between mb-10">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <CheckCircle2 className="size-7 text-green-500 shrink-0" aria-hidden="true" />
                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                  Order confirmed
                </h1>
              </div>
              <p className="text-sm text-muted-foreground">
                Order{" "}
                <span className="font-medium text-foreground">#{orderNumber}</span>
                {orderDate && (
                  <>
                    {" "}·{" "}
                    <time dateTime={orderDate}>{orderDate}</time>
                  </>
                )}
              </p>
            </div>
          </div>
        )}

        {variant === "two-column" ? (
          <div className="lg:grid lg:grid-cols-12 lg:gap-x-12">
            {/* Items (left) */}
            <div className="lg:col-span-7">
              <h2 className="text-base font-semibold text-foreground mb-2">Items</h2>
              {renderItems(ImageOrderLine)}
            </div>

            {/* Summary (right) */}
            <div className="mt-10 lg:col-span-5 lg:mt-0 space-y-8">
              <div className="rounded-xl border border-border bg-muted/30 p-6">
                <h2 className="text-base font-semibold text-foreground mb-4">Order summary</h2>
                <TotalsBlock
                  subtotal={subtotal}
                  discount={discount}
                  shipping={shipping}
                  tax={tax}
                  total={total}
                  paymentMethod={paymentMethod}
                />
              </div>

              {shippingAddress && (
                <div className="rounded-xl border border-border p-6">
                  <h2 className="text-sm font-semibold text-foreground mb-2">Shipping to</h2>
                  <address className="text-sm text-muted-foreground not-italic space-y-0.5">
                    <p className="font-medium text-foreground">{shippingAddress.name}</p>
                    <p>{shippingAddress.line1}</p>
                    {shippingAddress.line2 && <p>{shippingAddress.line2}</p>}
                    <p>
                      {shippingAddress.city}, {shippingAddress.state} {shippingAddress.zip}
                    </p>
                    <p>{shippingAddress.country}</p>
                  </address>
                </div>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Items */}
            {variant === "with-image"
              ? renderItems(ImageOrderLine)
              : renderItems(SimpleOrderLine)}

            {/* Totals */}
            <div className="mt-8 rounded-xl border border-border bg-muted/30 p-6">
              <TotalsBlock
                subtotal={subtotal}
                discount={discount}
                shipping={shipping}
                tax={tax}
                total={total}
                paymentMethod={paymentMethod}
              />
            </div>

            {shippingAddress && (
              <div className="mt-6 rounded-xl border border-border p-6">
                <h2 className="text-sm font-semibold text-foreground mb-2">Shipping to</h2>
                <address className="text-sm text-muted-foreground not-italic space-y-0.5">
                  <p className="font-medium text-foreground">{shippingAddress.name}</p>
                  <p>{shippingAddress.line1}</p>
                  {shippingAddress.line2 && <p>{shippingAddress.line2}</p>}
                  <p>
                    {shippingAddress.city}, {shippingAddress.state} {shippingAddress.zip}
                  </p>
                  <p>{shippingAddress.country}</p>
                </address>
              </div>
            )}
          </>
        )}

        {/* Actions */}
        {(continueShoppingHref || trackOrderHref) && (
          <div className="mt-8 flex flex-wrap gap-4">
            {continueShoppingHref && (
              <Button variant="outline" asChild>
                <Link href={continueShoppingHref}>Continue Shopping</Link>
              </Button>
            )}
            {trackOrderHref && (
              <Button asChild>
                <Link href={trackOrderHref}>Track Order</Link>
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
