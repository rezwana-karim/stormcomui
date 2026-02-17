"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { CartItemComponent } from "../components/cart-item";
import { EmptyState } from "../components/empty-state";
import { ShoppingBag, ArrowRight } from "lucide-react";
import { useStoreUrl } from "@/components/storefront/store-url-provider";
import { useCart } from "@/lib/stores/cart-store";

/**
 * Shopping cart page with totals and checkout CTA
 * Cart state managed in localStorage
 */
export default function CartPage() {
  const params = useParams<{ slug: string }>();
  const storeSlug = params.slug;
  const { storeUrl } = useStoreUrl();
  
  // Use proper Zustand selectors for reactive updates
  // Subscribe to items array directly to trigger re-renders on cart changes
  const items = useCart((state) => state.items);
  const setStoreSlug = useCart((state) => state.setStoreSlug);
  const updateQuantity = useCart((state) => state.updateQuantity);
  const removeItem = useCart((state) => state.removeItem);
  const clearCart = useCart((state) => state.clearCart);
  const getSubtotal = useCart((state) => state.getSubtotal);

  // Initialize store slug - loads cart from localStorage for this store
  useEffect(() => {
    setStoreSlug(storeSlug);
  }, [storeSlug, setStoreSlug]);

  // Handle quantity change
  const handleQuantityChange = (key: string, quantity: number) => {
    updateQuantity(key, quantity);
  };

  // Handle remove item
  const handleRemove = (key: string) => {
    removeItem(key);
  };

  // Handle clear cart
  const handleClearCart = () => {
    if (window.confirm("Are you sure you want to clear your cart?")) {
      clearCart();
    }
  };

  // Calculate totals - Cart shows subtotal only, courier is added at checkout
  const subtotal = getSubtotal();

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16">
        <EmptyState
          icon={<ShoppingBag className="h-16 w-16" />}
          title="Your cart is empty"
          description="Looks like you haven't added anything to your cart yet."
          actionLabel="Start Shopping"
          actionHref={storeUrl("/products")}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold mb-2">Shopping Cart</h1>
          <p className="text-muted-foreground">
            {items.length} {items.length === 1 ? "item" : "items"} in your cart
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Cart Items</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-0">
                  {items.map((item) => (
                    <CartItemComponent
                      key={item.key}
                      item={item}
                      storeSlug={storeSlug}
                      onQuantityChange={handleQuantityChange}
                      onRemove={handleRemove}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Continue Shopping & Clear Cart */}
            <div className="mt-6 flex gap-4">
              <Button variant="outline" asChild>
                <Link href={storeUrl("/products")}>
                  ← Continue Shopping
                </Link>
              </Button>
              <Button variant="outline" onClick={handleClearCart}>
                Clear Cart
              </Button>
            </div>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <Card className="sticky top-24">
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Subtotal */}
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-medium">৳{subtotal.toFixed(2)}</span>
                </div>

                {/* Shipping/Courier Notice */}
                <div className="text-xs text-muted-foreground bg-muted p-3 rounded-md">
                  Delivery charges will be calculated at checkout based on your location.
                </div>

                <Separator />

                {/* Estimated Total */}
                <div className="flex justify-between text-lg font-bold">
                  <span>Estimated Total</span>
                  <span>৳{subtotal.toFixed(2)}</span>
                </div>
                <p className="text-xs text-muted-foreground">+ delivery charges at checkout</p>

                {/* Checkout Button */}
                <Button size="lg" className="w-full" asChild>
                  <Link href={storeUrl("/checkout")}>
                    Proceed to Checkout
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Link>
                </Button>

                {/* Trust Badges */}
                <div className="pt-4 space-y-2 text-xs text-center text-muted-foreground">
                  <p>🔒 Secure Checkout</p>
                  <p>✓ 30-Day Returns</p>
                  <p>✓ Quality Guaranteed</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
