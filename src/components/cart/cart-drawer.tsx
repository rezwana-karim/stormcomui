"use client";

import * as React from "react";
import Image from "next/image";
import { Minus, Plus, ShoppingCart, Trash2, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

/**
 * Cart item type
 */
export interface CartItem {
  id: string;
  productId: string;
  variantId?: string;
  name: string;
  variantName?: string;
  price: number;
  compareAtPrice?: number;
  quantity: number;
  image?: string;
  maxQuantity?: number;
}

/**
 * CartDrawer component props
 */
interface CartDrawerProps {
  /** Cart items */
  items: CartItem[];
  /** Currency symbol */
  currency?: string;
  /** Callback when quantity changes */
  onQuantityChange?: (itemId: string, quantity: number) => void;
  /** Callback when item is removed */
  onRemoveItem?: (itemId: string) => void;
  /** Callback for checkout */
  onCheckout?: () => void;
  /** Callback for continue shopping */
  onContinueShopping?: () => void;
  /** Whether cart is loading */
  isLoading?: boolean;
  /** Custom trigger element */
  trigger?: React.ReactNode;
  /** Additional CSS classes */
  className?: string;
  /** Open state (controlled) */
  open?: boolean;
  /** Open state change handler */
  onOpenChange?: (open: boolean) => void;
}

/**
 * Format price with currency
 */
function formatPrice(price: number, currency: string = "$"): string {
  return `${currency}${price.toFixed(2)}`;
}

/**
 * CartDrawer - Mobile-friendly shopping cart drawer
 * 
 * Features:
 * - Slide-in drawer from right side
 * - Full cart item management (quantity, remove)
 * - Subtotal and checkout button
 * - Empty cart state
 * - Loading states
 * - Accessible with keyboard navigation
 * 
 * @example
 * <CartDrawer
 *   items={cartItems}
 *   onQuantityChange={(id, qty) => updateCart(id, qty)}
 *   onRemoveItem={(id) => removeFromCart(id)}
 *   onCheckout={() => router.push('/checkout')}
 * />
 */
export function CartDrawer({
  items,
  currency = "$",
  onQuantityChange,
  onRemoveItem,
  onCheckout,
  onContinueShopping,
  isLoading = false,
  trigger,
  className,
  open,
  onOpenChange,
}: CartDrawerProps) {
  // Calculate totals
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const savings = items.reduce((sum, item) => {
    if (item.compareAtPrice && item.compareAtPrice > item.price) {
      return sum + (item.compareAtPrice - item.price) * item.quantity;
    }
    return sum;
  }, 0);

  // Handle quantity update
  const handleQuantityChange = (itemId: string, delta: number) => {
    const item = items.find((i) => i.id === itemId);
    if (!item) return;

    const newQuantity = item.quantity + delta;
    if (newQuantity < 1) {
      onRemoveItem?.(itemId);
      return;
    }

    if (item.maxQuantity && newQuantity > item.maxQuantity) {
      return;
    }

    onQuantityChange?.(itemId, newQuantity);
  };

  // Default trigger
  const defaultTrigger = (
    <Button variant="outline" size="icon" className="relative">
      <ShoppingCart className="h-5 w-5" />
      {itemCount > 0 && (
        <Badge
          variant="destructive"
          className="absolute -right-2 -top-2 h-5 w-5 rounded-full p-0 text-xs"
        >
          {itemCount > 99 ? "99+" : itemCount}
        </Badge>
      )}
      <span className="sr-only">Open cart ({itemCount} items)</span>
    </Button>
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>{trigger || defaultTrigger}</SheetTrigger>
      
      <SheetContent className={cn("flex w-full flex-col sm:max-w-lg", className)}>
        <SheetHeader>
          <div className="flex items-center justify-between">
            <SheetTitle className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" />
              Your Cart
              {itemCount > 0 && (
                <Badge variant="secondary">{itemCount}</Badge>
              )}
            </SheetTitle>
            <SheetClose asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <X className="h-4 w-4" />
                <span className="sr-only">Close cart</span>
              </Button>
            </SheetClose>
          </div>
          <SheetDescription>
            {items.length === 0
              ? "Your cart is empty"
              : `${itemCount} item${itemCount !== 1 ? "s" : ""} in your cart`}
          </SheetDescription>
        </SheetHeader>

        {/* Cart Content */}
        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 py-8">
            <ShoppingCart className="h-16 w-16 text-muted-foreground/50" />
            <p className="text-center text-muted-foreground">
              Your cart is empty. Add some items to get started!
            </p>
            <SheetClose asChild>
              <Button
                variant="default"
                onClick={onContinueShopping}
              >
                Continue Shopping
              </Button>
            </SheetClose>
          </div>
        ) : (
          <>
            {/* Cart Items */}
            <ScrollArea className="flex-1 -mx-6 px-6">
              <div className="space-y-4 py-4">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-4 rounded-lg border p-3"
                  >
                    {/* Product Image */}
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-md bg-muted">
                      {item.image ? (
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          className="object-cover"
                          sizes="80px"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <ShoppingCart className="h-8 w-8 text-muted-foreground/50" />
                        </div>
                      )}
                    </div>

                    {/* Product Details */}
                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <h4 className="line-clamp-1 font-medium">
                          {item.name}
                        </h4>
                        {item.variantName && (
                          <p className="text-sm text-muted-foreground">
                            {item.variantName}
                          </p>
                        )}
                      </div>

                      {/* Price & Quantity */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {item.compareAtPrice &&
                          item.compareAtPrice > item.price ? (
                            <>
                              <span className="font-medium text-destructive">
                                {formatPrice(item.price, currency)}
                              </span>
                              <span className="text-sm text-muted-foreground line-through">
                                {formatPrice(item.compareAtPrice, currency)}
                              </span>
                            </>
                          ) : (
                            <span className="font-medium">
                              {formatPrice(item.price, currency)}
                            </span>
                          )}
                        </div>

                        {/* Quantity Controls */}
                        <div className="flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => handleQuantityChange(item.id, -1)}
                            disabled={isLoading}
                            aria-label="Decrease quantity"
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="w-8 text-center text-sm font-medium">
                            {item.quantity}
                          </span>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => handleQuantityChange(item.id, 1)}
                            disabled={
                              isLoading ||
                              (item.maxQuantity !== undefined &&
                                item.quantity >= item.maxQuantity)
                            }
                            aria-label="Increase quantity"
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-destructive hover:text-destructive"
                            onClick={() => onRemoveItem?.(item.id)}
                            disabled={isLoading}
                            aria-label="Remove item"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>

            <Separator />

            {/* Cart Footer */}
            <SheetFooter className="flex-col gap-3 sm:flex-col">
              {/* Savings */}
              {savings > 0 && (
                <div className="flex items-center justify-between rounded-lg bg-green-50 p-3 dark:bg-green-950/20">
                  <span className="text-sm text-green-700 dark:text-green-400">
                    You&apos;re saving
                  </span>
                  <span className="font-medium text-green-700 dark:text-green-400">
                    {formatPrice(savings, currency)}
                  </span>
                </div>
              )}

              {/* Subtotal */}
              <div className="flex items-center justify-between text-lg">
                <span className="font-medium">Subtotal</span>
                <span className="font-bold">
                  {formatPrice(subtotal, currency)}
                </span>
              </div>

              <p className="text-center text-xs text-muted-foreground">
                Shipping and taxes calculated at checkout
              </p>

              {/* Checkout Button */}
              <Button
                size="lg"
                className="w-full"
                onClick={onCheckout}
                disabled={isLoading || items.length === 0}
              >
                {isLoading ? "Processing..." : "Proceed to Checkout"}
              </Button>

              {/* Continue Shopping */}
              <SheetClose asChild>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={onContinueShopping}
                >
                  Continue Shopping
                </Button>
              </SheetClose>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

export default CartDrawer;
