"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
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
  AlertCircle,
  Loader2,
  RefreshCw,
  Download,
  FileText
} from "lucide-react";
import { toast } from "sonner";
import { useStoreUrl } from "@/components/storefront/store-url-provider";

interface OrderDetails {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  total: number;
  currency: string;
  createdAt: string;
  customerEmail?: string | null;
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
 * 
 * Includes payment verification polling for local development
 * where SSLCommerz callbacks can't reach localhost
 */
export default function CheckoutSuccessPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { storeUrl, storeApiUrl } = useStoreUrl();
  const orderId = searchParams.get("orderId");
  const transactionId = searchParams.get("tran_id");
  const paymentStatus = searchParams.get("status");

  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [verificationAttempts, setVerificationAttempts] = useState(0);
  const [isDownloadingInvoice, setIsDownloadingInvoice] = useState(false);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const fetchOrder = useCallback(async () => {
    if (!orderId) return;
    
    try {
      setLoading(true);
      const apiUrl = storeApiUrl(`/orders/${orderId}`);
      console.log('📦 Fetching order from:', apiUrl);
      
      const response = await fetch(apiUrl);
      console.log('📦 API Response status:', response.status);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch order details: ${response.status}`);
      }
      
      const data = await response.json();
      console.log('📦 Order data received:', data);
      setOrder(data.order);
      return data.order;
    } catch (err) {
      console.error("❌ Error fetching order:", err);
      setError("Unable to load order details");
      return null;
    } finally {
      setLoading(false);
    }
  }, [orderId, storeApiUrl]);

  // Verify payment status with SSLCommerz
  const verifyPayment = useCallback(async () => {
    if (!orderId) return false;
    
    try {
      setVerifying(true);
      const response = await fetch(storeApiUrl(`/orders/${orderId}/verify-payment`), {
        method: 'POST',
      });
      
      const data = await response.json();
      console.log('Payment verification result:', data);
      
      if (data.success && data.status === 'PAID') {
        // Payment confirmed! Update order state
        toast.success("Payment confirmed!", {
          description: "Your payment has been verified successfully.",
        });
        await fetchOrder();
        return true;
      } else if (data.status === 'FAILED') {
        toast.error("Payment failed", {
          description: data.message || "Please try again or contact support.",
        });
        return true; // Stop polling
      }
      
      return false; // Keep polling
    } catch (err) {
      console.error("Payment verification error:", err);
      return false;
    } finally {
      setVerifying(false);
      setVerificationAttempts(prev => prev + 1);
    }
  }, [orderId, storeApiUrl, fetchOrder]);

  // Handle invoice download
  const handleDownloadInvoice = async () => {
    if (!order) return;

    try {
      setIsDownloadingInvoice(true);

      console.log('📥 Downloading invoice for order:', order.id);
      console.log('🔗 API URL:', storeApiUrl(`/orders/${order.id}/invoice`));

      const response = await fetch(storeApiUrl(`/orders/${order.id}/invoice`));

      if (!response.ok) {
        throw new Error('Failed to generate invoice');
      }

      // Get the PDF blob
      const blob = await response.blob();
      console.log('📄 PDF blob size:', blob.size, 'bytes');

      // Create a download link and trigger it
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `invoice-${order.orderNumber}-${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      console.log('✅ Invoice downloaded successfully');
      toast.success('Invoice downloaded successfully');
    } catch (error) {
      console.error('❌ Error downloading invoice:', error);
      toast.error('Failed to download invoice');
    } finally {
      setIsDownloadingInvoice(false);
    }
  };

  // Fetch order details
  useEffect(() => {
    if (orderId) {
      fetchOrder();
    }
  }, [orderId, fetchOrder]);

  // Auto-verify payment if still pending
  useEffect(() => {
    if (!order || order.paymentStatus === 'PAID' || order.paymentStatus === 'FAILED') {
      // Clear any existing poll interval
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
      return;
    }

    // If payment is PENDING, start polling for verification
    if (order.paymentStatus === 'PENDING' && verificationAttempts < 10) {
      // Poll every 3 seconds for up to 10 attempts (30 seconds)
      pollIntervalRef.current = setInterval(async () => {
        const confirmed = await verifyPayment();
        if (confirmed || verificationAttempts >= 10) {
          if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current);
            pollIntervalRef.current = null;
          }
        }
      }, 3000);

      return () => {
        if (pollIntervalRef.current) {
          clearInterval(pollIntervalRef.current);
          pollIntervalRef.current = null;
        }
      };
    }
  }, [order, verifyPayment, verificationAttempts]);

  // Redirect to cart if no orderId
  useEffect(() => {
    if (!orderId && !loading) {
      router.push(storeUrl("/cart"));
    }
  }, [orderId, router, storeUrl, loading]);

  // Manual verification trigger
  const handleManualVerify = async () => {
    await verifyPayment();
  };

  if (!orderId) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-green-50/50 to-background py-8 px-4">
        <div className="max-w-3xl mx-auto">
          <Card className="border-red-300 bg-red-50">
            <CardContent className="py-6">
              <div className="flex items-center gap-3">
                <AlertCircle className="h-6 w-6 text-red-600" />
                <div>
                  <p className="font-semibold text-red-900">Missing Order ID</p>
                  <p className="text-sm text-red-800 mt-1">
                    This success page requires an order ID. Please return to the store and complete your order again.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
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
        {/* DEBUG: Show page state */}
        {process.env.NODE_ENV === 'development' && (
          <Card className="border-purple-200 bg-purple-50">
            <CardContent className="py-3 text-xs">
              <p>🐛 <strong>DEBUG:</strong> orderId={orderId}, loading={loading}, order={order ? '✓' : '✗'}, error={error ? '✓' : '✗'}</p>
            </CardContent>
          </Card>
        )}

        {/* ERROR BANNER - Always visible if there's an error */}
        {error && (
          <Card className="border-red-300 bg-red-50">
            <CardContent className="py-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-semibold text-red-900">Order Loading Error</p>
                  <p className="text-sm text-red-800 mt-1">{error}</p>
                  <p className="text-xs text-red-700 mt-2">
                    If this persists:
                    <br />• Try refreshing the page (F5)
                    <br />• Clear browser cache and cookies
                    <br />• Contact support if problem continues
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Verification in progress banner */}
        {order?.paymentStatus === 'PENDING' && (
          <Card className="border-yellow-200 bg-yellow-50">
            <CardContent className="py-4">
              <div className="flex items-center gap-3">
                {verifying ? (
                  <Loader2 className="h-5 w-5 animate-spin text-yellow-600" />
                ) : (
                  <Clock className="h-5 w-5 text-yellow-600" />
                )}
                <div className="flex-1">
                  <p className="font-medium text-yellow-800">
                    {verifying ? 'Verifying payment...' : 'Payment verification pending'}
                  </p>
                  <p className="text-sm text-yellow-700">
                    {verifying 
                      ? 'Please wait while we confirm your payment with SSLCommerz.'
                      : `We're confirming your payment. This may take a moment.`}
                  </p>
                </div>
                {!verifying && verificationAttempts < 10 && (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={handleManualVerify}
                    className="border-yellow-300 text-yellow-800 hover:bg-yellow-100"
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Verify Now
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Success Header */}
        <Card className={`${order?.paymentStatus === 'PAID' ? 'border-green-200 bg-gradient-to-r from-green-50 to-emerald-50' : 'border-gray-200 bg-gradient-to-r from-gray-50 to-slate-50'}`}>
          <CardHeader className="text-center space-y-4 pb-4">
            <div className={`mx-auto w-20 h-20 rounded-full flex items-center justify-center shadow-lg ${order?.paymentStatus === 'PAID' ? 'bg-green-100 shadow-green-200/50' : 'bg-gray-100 shadow-gray-200/50'}`}>
              {order?.paymentStatus === 'PAID' ? (
                <Check className="h-10 w-10 text-green-600" strokeWidth={3} />
              ) : order?.paymentStatus === 'PENDING' ? (
                <Clock className="h-10 w-10 text-yellow-600" strokeWidth={2} />
              ) : (
                <Check className="h-10 w-10 text-gray-600" strokeWidth={3} />
              )}
            </div>
            <div>
              <CardTitle className={`text-3xl ${order?.paymentStatus === 'PAID' ? 'text-green-800' : 'text-gray-800'}`}>
                {order?.paymentStatus === 'PAID' ? 'Payment Successful!' : 
                 order?.paymentStatus === 'PENDING' ? 'Order Placed!' : 'Order Confirmed!'}
              </CardTitle>
              <CardDescription className={`text-base mt-2 ${order?.paymentStatus === 'PAID' ? 'text-green-700' : 'text-gray-700'}`}>
                {order?.paymentStatus === 'PAID' 
                  ? 'Your order has been confirmed and is being processed'
                  : 'Your order has been placed. Payment verification in progress.'}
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
                ) : verifying ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-yellow-600" />
                    <span className="text-sm text-yellow-600">Verifying...</span>
                  </div>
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

        {/* Download Invoice Section - Highlighted */}
        <Card className="bg-gradient-to-br from-amber-50 to-amber-100/50 border-2 border-amber-300 dark:from-amber-950/50 dark:to-amber-900/30 dark:border-amber-600 shadow-md">
          <CardContent className="pt-6">
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-amber-200/50 dark:bg-amber-700/30 rounded-lg">
                  <FileText className="h-6 w-6 text-amber-700 dark:text-amber-300" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-amber-900 dark:text-amber-50">Need Your Invoice?</h3>
                  <p className="text-sm text-amber-800 dark:text-amber-200">
                    Download your invoice for accounting, warranty, or record-keeping purposes
                  </p>
                </div>
              </div>
              <Button
                onClick={handleDownloadInvoice}
                disabled={!order || isDownloadingInvoice || (loading && !order) || !!error}
                className={`w-full font-semibold transition-all ${
                  loading && !order 
                    ? 'bg-amber-500 hover:bg-amber-600 text-white' 
                    : error 
                    ? '' 
                    : 'bg-amber-600 hover:bg-amber-700 text-white'
                }`}
                size="lg"
                variant={error ? "destructive" : loading && !order ? "default" : "default"}
                title={error ? error : loading ? 'Loading order...' : !order ? 'Order not loaded' : 'Download Invoice'}
              >
                {isDownloadingInvoice ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Generating Invoice...
                  </>
                ) : loading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Loading Order...
                  </>
                ) : error ? (
                  <>
                    <AlertCircle className="mr-2 h-5 w-5" />
                    Error Loading Order
                  </>
                ) : (
                  <>
                    <Download className="mr-2 h-5 w-5" />
                    Download Invoice
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Track Order Button */}
        {order && order.customerEmail && (
          <Button
            asChild
            variant="outline"
            className="w-full"
            size="lg"
          >
            <Link
              href={storeUrl(`/orders/view?orderNumber=${encodeURIComponent(order.orderNumber)}&email=${encodeURIComponent(order.customerEmail)}`)}
            >
              <Package className="mr-2 h-5 w-5" />
              Track Your Order
            </Link>
          </Button>
        )}

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Button asChild className="flex-1" size="lg">
            <Link href={storeUrl("/products")}>
              Continue Shopping
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
          <Button variant="outline" asChild className="flex-1" size="lg">
            <Link href={storeUrl("/")}>
              Back to Store
            </Link>
          </Button>
        </div>

        {/* Support Footer */}
        <div className="text-center py-4">
          <p className="text-sm text-muted-foreground">
            Questions about your order?{" "}
            <Link href={storeUrl("/contact")} className="text-primary hover:underline">
              Contact Support
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
