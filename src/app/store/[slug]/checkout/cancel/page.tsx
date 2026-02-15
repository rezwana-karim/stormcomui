"use client";

import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  XOctagon, 
  ArrowLeft, 
  ShoppingCart,
  Clock,
  Info
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

/**
 * Payment cancelled page
 * Displayed when user cancels at SSLCommerz gateway
 */
export default function CheckoutCancelPage() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const storeSlug = params.slug;
  
  const orderId = searchParams.get("orderId");

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50/50 to-background py-8 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Cancel Header */}
        <Card className="border-amber-200">
          <CardHeader className="text-center space-y-4">
            <div className="mx-auto w-20 h-20 rounded-full bg-amber-100 flex items-center justify-center">
              <XOctagon className="h-10 w-10 text-amber-600" />
            </div>
            <div>
              <CardTitle className="text-2xl text-amber-800">Payment Cancelled</CardTitle>
              <CardDescription className="text-base mt-2">
                You cancelled the payment process
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Info Alert */}
            <Alert className="bg-blue-50 border-blue-200">
              <Info className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-800">
                Don&apos;t worry! Your cart items are still saved and no payment was processed.
              </AlertDescription>
            </Alert>

            {/* Order Reference */}
            {orderId && (
              <div className="bg-muted p-4 rounded-lg">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Order Reference</span>
                  <span className="font-mono">{orderId.slice(0, 8).toUpperCase()}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  This order has been saved and can be completed later
                </p>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-col gap-3 pt-4">
              <Button asChild className="w-full" size="lg">
                <Link href={`/store/${storeSlug}/checkout`}>
                  <Clock className="mr-2 h-4 w-4" />
                  Complete Payment
                </Link>
              </Button>
              
              <Button variant="outline" asChild className="w-full" size="lg">
                <Link href={`/store/${storeSlug}/cart`}>
                  <ShoppingCart className="mr-2 h-4 w-4" />
                  View Cart
                </Link>
              </Button>

              <Button variant="ghost" asChild className="w-full">
                <Link href={`/store/${storeSlug}/products`}>
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Continue Shopping
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Help Section */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Why was I redirected here?</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              This page appears when you click &quot;Cancel&quot; or close the payment window 
              before completing the transaction.
            </p>
            <p>
              <strong className="text-foreground">Your options:</strong>
            </p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Click &quot;Complete Payment&quot; to try again with the same order</li>
              <li>Return to your cart to modify items before checkout</li>
              <li>Continue shopping and checkout later</li>
            </ul>
          </CardContent>
        </Card>

        {/* Support Footer */}
        <div className="text-center py-4">
          <p className="text-sm text-muted-foreground">
            Need help?{" "}
            <Link href={`/store/${storeSlug}/contact`} className="text-primary hover:underline">
              Contact Support
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
