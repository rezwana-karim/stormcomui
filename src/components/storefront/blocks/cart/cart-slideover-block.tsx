"use client";
/**
 * Cart Slide-over Block
 *
 * Ported from tailwind-css-prebuild-ui-themes shopping-carts/slide_over.jsx.
 * Replaces @headlessui Dialog + Transition with shadcn Sheet.
 * All colours use CSS theme variables.
 */

import { Fragment } from "react";
import Image from "next/image";
import Link from "next/link";
import { X, ShoppingBag, Minus, Plus, Trash2 } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import type { CartBlockProps, CartItem } from "../types";

// ── Line item ──────────────────────────────────────────────────────────
function CartLineItem({
  item,
  onUpdateQuantity,
  onRemoveItem,
}: {
  item: CartItem;
  onUpdateQuantity?: (id: string, qty: number) => void;
  onRemoveItem?: (id: string) => void;
}) {
  return (
    <li className="flex py-6 gap-4">
      {/* Product image */}
      <div className="relative size-24 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
        {item.imageSrc ? (
          <Image
            src={item.imageSrc}
            alt={item.imageAlt}
            fill
            className="object-cover object-center"
            unoptimized
          />
        ) : (
          <div className="size-full flex items-center justify-center">
            <ShoppingBag className="size-8 text-muted-foreground/30" />
          </div>
        )}
      </div>

      {/* Details */}
      <div className="flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm font-medium text-foreground truncate">
              <Link
                href={item.href}
                className="hover:text-primary transition-colors focus-visible:underline"
              >
                {item.name}
              </Link>
            </h3>
            {(item.color || item.size) && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {[item.color, item.size].filter(Boolean).join(" · ")}
              </p>
            )}
            {item.inStock === false && (
              <p className="mt-0.5 text-xs text-destructive font-medium">Out of stock</p>
            )}
          </div>
          {/* Price */}
          <p className="text-sm font-medium text-foreground shrink-0">{item.price}</p>
        </div>

        {/* Quantity controls + remove */}
        <div className="mt-auto flex items-center justify-between">
          {onUpdateQuantity ? (
            <div className="flex items-center gap-1 rounded-md border border-border">
              <button
                type="button"
                onClick={() => onUpdateQuantity(item.id, Math.max(0, item.quantity - 1))}
                className="p-1.5 text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
                aria-label={`Decrease quantity of ${item.name}`}
                disabled={item.quantity <= 1}
              >
                <Minus className="size-3" aria-hidden="true" />
              </button>
              <span
                className="min-w-[2rem] text-center text-xs font-medium text-foreground"
                aria-label={`Quantity: ${item.quantity}`}
              >
                {item.quantity}
              </span>
              <button
                type="button"
                onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                className="p-1.5 text-muted-foreground hover:text-foreground transition-colors"
                aria-label={`Increase quantity of ${item.name}`}
              >
                <Plus className="size-3" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">Qty {item.quantity}</p>
          )}

          {onRemoveItem && (
            <button
              type="button"
              onClick={() => onRemoveItem(item.id)}
              className="text-xs text-muted-foreground hover:text-destructive transition-colors flex items-center gap-1"
              aria-label={`Remove ${item.name} from cart`}
            >
              <Trash2 className="size-3" aria-hidden="true" />
              Remove
            </button>
          )}
        </div>
      </div>
    </li>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// Cart Slide-over (Sheet)
// ═══════════════════════════════════════════════════════════════════════

/**
 * CartSlideoverBlock
 *
 * A slide-over (Sheet) shopping cart panel.
 * Rendered client-side only; open/close controlled externally.
 *
 * @example
 * <CartSlideoverBlock
 *   open={cartOpen}
 *   onClose={() => setCartOpen(false)}
 *   items={cartItems}
 *   subtotal="$239.00"
 *   checkoutHref="/checkout"
 *   continueShoppingHref="/products"
 * />
 */
export function CartSlideoverBlock({
  items,
  subtotal,
  shippingNote = "Shipping and taxes calculated at checkout.",
  checkoutHref,
  continueShoppingHref,
  onUpdateQuantity,
  onRemoveItem,
  open = false,
  onClose,
}: CartBlockProps) {
  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose?.()}>
      <SheetContent className="flex flex-col gap-0 p-0 sm:max-w-md w-full">
        {/* Header */}
        <SheetHeader className="px-4 py-5 border-b border-border sm:px-6">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-base font-semibold text-foreground flex items-center gap-2">
              <ShoppingBag className="size-5 text-primary" aria-hidden="true" />
              Shopping Cart
              {items.length > 0 && (
                <span className="ml-1 rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
                  {items.reduce((acc, i) => acc + i.quantity, 0)}
                </span>
              )}
            </SheetTitle>
          </div>
        </SheetHeader>

        {/* Body */}
        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-6 px-6 py-20 text-center">
            <div className="size-20 rounded-full bg-muted flex items-center justify-center">
              <ShoppingBag className="size-10 text-muted-foreground/40" />
            </div>
            <div>
              <p className="text-base font-medium text-foreground">Your cart is empty</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Start shopping to add items to your cart.
              </p>
            </div>
            <Button asChild variant="outline" onClick={onClose}>
              <Link href={continueShoppingHref}>Continue Shopping</Link>
            </Button>
          </div>
        ) : (
          <>
            <ScrollArea className="flex-1 px-4 sm:px-6">
              <ul role="list" className="divide-y divide-border">
                {items.map((item) => (
                  <CartLineItem
                    key={item.id}
                    item={item}
                    onUpdateQuantity={onUpdateQuantity}
                    onRemoveItem={onRemoveItem}
                  />
                ))}
              </ul>
            </ScrollArea>

            {/* Footer */}
            <div className="border-t border-border px-4 py-6 sm:px-6">
              <div className="flex justify-between text-base font-medium text-foreground">
                <p>Subtotal</p>
                <p>{subtotal}</p>
              </div>
              {shippingNote && (
                <p className="mt-0.5 text-sm text-muted-foreground">{shippingNote}</p>
              )}

              <div className="mt-6 space-y-3">
                <Button asChild className="w-full" size="lg">
                  <Link href={checkoutHref}>Checkout</Link>
                </Button>
                <div className="flex justify-center text-center text-sm text-muted-foreground">
                  <p>
                    or{" "}
                    <button
                      type="button"
                      className="font-medium text-primary hover:text-primary/80 transition-colors focus-visible:underline"
                      onClick={onClose}
                    >
                      Continue Shopping
                      <span aria-hidden="true"> &rarr;</span>
                    </button>
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

// ── Cart Popover (compact, for desktop nav) ────────────────────────────
export function CartSummaryMini({
  items,
  subtotal,
  checkoutHref,
}: Pick<CartBlockProps, "items" | "subtotal" | "checkoutHref">) {
  const totalQty = items.reduce((a, i) => a + i.quantity, 0);

  return (
    <div className="w-80 p-4">
      <h3 className="text-sm font-semibold text-foreground mb-3">
        Cart ({totalQty} {totalQty === 1 ? "item" : "items"})
      </h3>

      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4 text-center">Your cart is empty</p>
      ) : (
        <>
          <ul className="space-y-3 max-h-60 overflow-y-auto">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-3">
                <div className="relative size-12 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
                  {item.imageSrc ? (
                    <Image src={item.imageSrc} alt={item.imageAlt} fill className="object-cover" unoptimized />
                  ) : null}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{item.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.price} × {item.quantity}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <Separator className="my-3" />
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-foreground">Subtotal</span>
            <span className="text-sm font-semibold text-foreground">{subtotal}</span>
          </div>
          <Button asChild size="sm" className="w-full">
            <Link href={checkoutHref}>View Cart & Checkout</Link>
          </Button>
        </>
      )}
    </div>
  );
}

export type { CartBlockProps, CartItem };
