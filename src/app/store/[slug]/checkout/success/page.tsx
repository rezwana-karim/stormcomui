"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Check, Package, Mail, ArrowRight, Download, RefreshCw } from "lucide-react";
import { toast } from "sonner";

/**
 * Order success page
 * Displayed after successful checkout
 */
export default function CheckoutSuccessPage() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const storeSlug = params.slug;
  const orderId = searchParams.get("orderId");
  const orderNumberFromUrl = searchParams.get("orderNumber");
  const [isDownloadingInvoice, setIsDownloadingInvoice] = useState(false);
  const [orderNumber, setOrderNumber] = useState<string | null>(orderNumberFromUrl);
  const [isLoadingOrder, setIsLoadingOrder] = useState(!orderNumberFromUrl);

  // Redirect to cart if no orderId
  useEffect(() => {
    if (!orderId) {
      router.push(`/store/${storeSlug}/cart`);
    }
  }, [orderId, router, storeSlug]);

  // Fetch order details to get the order number (only if not in URL)
  useEffect(() => {
    const fetchOrderDetails = async () => {
      if (!orderId || orderNumberFromUrl) return;
      
      try {
        setIsLoadingOrder(true);
        const response = await fetch(`/api/store/${storeSlug}/orders/${orderId}`);
        
        if (response.ok) {
          const data = await response.json();
          setOrderNumber(data.order?.orderNumber || null);
        }
      } catch (error) {
        console.error('Failed to fetch order details:', error);
      } finally {
        setIsLoadingOrder(false);
      }
    };

    fetchOrderDetails();
  }, [orderId, storeSlug, orderNumberFromUrl]);

  // Handle invoice download
  const handleDownloadInvoice = async () => {
    if (!orderId) {
      console.error('❌ No orderId available');
      toast.error('Cannot download invoice - order ID missing');
      return;
    }

    try {
      setIsDownloadingInvoice(true);
      
      // Fetch the invoice PDF from the public storefront endpoint (no auth required)
      const response = await fetch(`/api/store/${storeSlug}/orders/${orderId}/invoice`);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to generate invoice');
      }

      // Get the PDF blob
      const blob = await response.blob();
      
      // Create a download link and trigger it
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `invoice-${orderId.slice(0, 8)}-${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast.success('Invoice downloaded successfully');
    } catch (error) {
      toast.error('Failed to download invoice', {
        description: error instanceof Error ? error.message : 'Please try again'
      });
    } finally {
      setIsDownloadingInvoice(false);
    }
  };

  if (!orderId) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="max-w-2xl w-full">
        <CardHeader className="text-center space-y-4">
          <div className="mx-auto w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
            <Check className="h-8 w-8 text-green-600" />
          </div>
          <div>
            <CardTitle className="text-3xl">Order Confirmed!</CardTitle>
            <CardDescription className="text-base mt-2">
              Thank you for your purchase
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Order Number */}
          <div className="bg-muted p-4 rounded-lg">
            <p className="text-sm text-muted-foreground mb-1">Order Number</p>
            <p className="text-lg font-mono font-bold">
              {isLoadingOrder ? (
                <span className="animate-pulse">Loading...</span>
              ) : (
                orderNumber || orderId?.slice(0, 8).toUpperCase()
              )}
            </p>
          </div>

          {/* What's Next */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">What happens next?</h3>
            
            <div className="space-y-3">
              <div className="flex gap-3">
                <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Mail className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium">Order Confirmation Email</p>
                  <p className="text-sm text-muted-foreground">
                    We&apos;ve sent a confirmation email with your order details
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Package className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium">Order Processing</p>
                  <p className="text-sm text-muted-foreground">
                    Your order is being prepared and will ship soon
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-3 pt-4">
            {/* INVOICE DOWNLOAD BUTTON - SUPER PROMINENT */}
            <Button
              onClick={handleDownloadInvoice}
              disabled={isDownloadingInvoice}
              variant="default"
              size="lg"
              className="w-full bg-green-600 hover:bg-green-700 text-white font-bold text-lg py-6"
            >
              {isDownloadingInvoice ? (
                <>
                  <RefreshCw className="mr-2 h-5 w-5 animate-spin" />
                  Generating Invoice...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-5 w-5" />
                  📄 DOWNLOAD INVOICE
                </>
              )}
            </Button>

            <Button asChild variant="outline" size="lg" className="w-full">
              <Link href={`/store/${storeSlug}/orders/track`}>
                <Package className="mr-2 h-4 w-4" />
                Track Your Order
              </Link>
            </Button>
            
            <div className="flex flex-col sm:flex-row gap-3">
              <Button asChild className="flex-1">
                <Link href={`/store/${storeSlug}/products`}>
                  Continue Shopping
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button variant="outline" asChild className="flex-1">
                <Link href={`/store/${storeSlug}`}>
                  Back to Store
                </Link>
              </Button>
            </div>
          </div>

          {/* Support */}
          <div className="text-center pt-4 border-t">
            <p className="text-sm text-muted-foreground">
              Need help? Contact our support team
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
