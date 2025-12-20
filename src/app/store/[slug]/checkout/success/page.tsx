"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Check, 
  Package, 
  Mail, 
  ArrowRight, 
  CreditCard, 
  ShieldCheck,
  Clock,
  Receipt,
  Truck,
  AlertCircle
} from "lucide-react";

interface OrderDetails {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  total: number;
  currency: string;
  createdAt: string;
  shippingAddress: {
    name: string;
    address: string;
    city: string;
    postalCode: string;
    country: string;
  } | null;
  items: Array<{
    id: string;
    name: string;
    quantity: number;
    price: number;
  }>;
  paymentAttempt?: {
    gatewayTransactionId: string;
    cardType?: string;
    cardBrand?: string;
    lastFour?: string;
    bankTransactionId?: string;
  };
}

/**
 * Order success page with SSLCommerz payment details
 * Displayed after successful checkout and payment
 */
export default function CheckoutSuccessPage() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const storeSlug = params.slug;
  const orderId = searchParams.get("orderId");
  const transactionId = searchParams.get("tran_id");
  const paymentStatus = searchParams.get("status");

  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOrder = useCallback(async () => {
    if (!orderId) return;
    
    try {
      setLoading(true);
      const response = await fetch(`/api/store/${storeSlug}/orders/${orderId}`);
      
      if (!response.ok) {
        throw new Error("Failed to fetch order details");
      }
      
      const data = await response.json();
      setOrder(data.order);
    } catch (err) {
      console.error("Error fetching order:", err);
      setError("Unable to load order details");
    } finally {
      setLoading(false);
    }
  }, [orderId, storeSlug]);

  // Fetch order details
  useEffect(() => {
    if (orderId) {
      fetchOrder();
    }
  }, [orderId, fetchOrder]);

  // Redirect to cart if no orderId
  useEffect(() => {
    if (!orderId && !loading) {
      router.push(`/store/${storeSlug}/cart`);
    }
  }, [orderId, router, storeSlug, loading]);

  if (!orderId) {
    return null;
  }

  const formatCurrency = (amount: number, currency = "BDT") => {
    return new Intl.NumberFormat("en-BD", {
      style: "currency",
      currency: currency,
      minimumFractionDigits: 2,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Intl.DateTimeFormat("en-BD", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(dateString));
  };

  const getPaymentStatusBadge = (status: string) => {
    switch (status?.toLowerCase()) {
      case "paid":
      case "completed":
        return <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Paid</Badge>;
      case "pending":
        return <Badge variant="secondary" className="bg-yellow-100 text-yellow-700">Pending</Badge>;
      case "failed":
        return <Badge variant="destructive">Failed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50/50 to-background py-8 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Success Header */}
        <Card className="border-green-200 bg-gradient-to-r from-green-50 to-emerald-50">
          <CardHeader className="text-center space-y-4 pb-4">
            <div className="mx-auto w-20 h-20 rounded-full bg-green-100 flex items-center justify-center shadow-lg shadow-green-200/50">
              <Check className="h-10 w-10 text-green-600" strokeWidth={3} />
            </div>
            <div>
              <CardTitle className="text-3xl text-green-800">Payment Successful!</CardTitle>
              <CardDescription className="text-base mt-2 text-green-700">
                Your order has been confirmed and is being processed
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="pt-0">
            {/* Transaction Details */}
            <div className="bg-white/80 backdrop-blur rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground flex items-center gap-2">
                  <Receipt className="h-4 w-4" />
                  Order Number
                </span>
                <span className="font-mono font-bold text-lg">
                  {order?.orderNumber || orderId.slice(0, 8).toUpperCase()}
                </span>
              </div>
              
              {transactionId && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground flex items-center gap-2">
                    <CreditCard className="h-4 w-4" />
                    Transaction ID
                  </span>
                  <span className="font-mono text-sm">
                    {transactionId}
                  </span>
                </div>
              )}
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4" />
                  Payment Status
                </span>
                {loading ? (
                  <Skeleton className="h-6 w-16" />
                ) : (
                  getPaymentStatusBadge(order?.paymentStatus || paymentStatus || "completed")
                )}
              </div>
              
              {order?.createdAt && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Order Date
                  </span>
                  <span className="text-sm">
                    {formatDate(order.createdAt)}
                  </span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Order Summary */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Package className="h-5 w-5" />
              Order Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {loading ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div key={i} className="flex justify-between">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-4 w-20" />
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="flex items-center gap-2 text-amber-600 bg-amber-50 p-3 rounded-lg">
                <AlertCircle className="h-4 w-4" />
                <span className="text-sm">{error}</span>
              </div>
            ) : order?.items && order.items.length > 0 ? (
              <>
                <div className="space-y-3">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex justify-between items-start">
                      <div>
                        <p className="font-medium">{item.name}</p>
                        <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                      </div>
                      <p className="font-medium">
                        {formatCurrency(item.price * item.quantity, order.currency)}
                      </p>
                    </div>
                  ))}
                </div>
                
                <Separator />
                
                <div className="flex justify-between font-bold text-lg">
                  <span>Total Paid</span>
                  <span className="text-green-600">
                    {formatCurrency(order.total, order.currency)}
                  </span>
                </div>
              </>
            ) : (
              <p className="text-muted-foreground text-center py-4">
                Order details will be sent to your email
              </p>
            )}

            {/* Payment Method Info */}
            {order?.paymentAttempt && (
              <>
                <Separator />
                <div className="bg-muted/50 p-3 rounded-lg">
                  <p className="text-sm font-medium mb-2">Payment Method</p>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <CreditCard className="h-4 w-4" />
                    {order.paymentAttempt.cardBrand && (
                      <span className="font-medium">{order.paymentAttempt.cardBrand}</span>
                    )}
                    {order.paymentAttempt.cardType && (
                      <span>{order.paymentAttempt.cardType}</span>
                    )}
                    {order.paymentAttempt.lastFour && (
                      <span>•••• {order.paymentAttempt.lastFour}</span>
                    )}
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Shipping Address */}
        {order?.shippingAddress && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Truck className="h-5 w-5" />
                Shipping Address
              </CardTitle>
            </CardHeader>
            <CardContent>
              <address className="not-italic text-muted-foreground">
                <p className="font-medium text-foreground">{order.shippingAddress.name}</p>
                <p>{order.shippingAddress.address}</p>
                <p>{order.shippingAddress.city}, {order.shippingAddress.postalCode}</p>
                <p>{order.shippingAddress.country}</p>
              </address>
            </CardContent>
          </Card>
        )}

        {/* What's Next */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">What happens next?</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-4">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Mail className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="font-medium">Confirmation Email Sent</p>
                <p className="text-sm text-muted-foreground">
                  Check your inbox for order confirmation and receipt
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Package className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="font-medium">Order Processing</p>
                <p className="text-sm text-muted-foreground">
                  Your items are being prepared for shipment
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Truck className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="font-medium">Shipping Updates</p>
                <p className="text-sm text-muted-foreground">
                  You&apos;ll receive tracking information once shipped
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Button asChild className="flex-1" size="lg">
            <Link href={`/store/${storeSlug}/products`}>
              Continue Shopping
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
          <Button variant="outline" asChild className="flex-1" size="lg">
            <Link href={`/store/${storeSlug}`}>
              Back to Store
            </Link>
          </Button>
        </div>

        {/* Support Footer */}
        <div className="text-center py-4">
          <p className="text-sm text-muted-foreground">
            Questions about your order?{" "}
            <Link href={`/store/${storeSlug}/contact`} className="text-primary hover:underline">
              Contact Support
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
