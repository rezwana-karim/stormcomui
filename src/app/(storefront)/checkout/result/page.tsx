// src/app/(storefront)/checkout/result/page.tsx
// Payment Result Page - Shows success/failure after bKash payment callback
"use client";

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { CheckCircle2, XCircle, AlertCircle, ArrowRight, Home, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

function PaymentResultContent() {
  const searchParams = useSearchParams();
  
  const status = searchParams.get('status') || 'error';
  const paymentID = searchParams.get('paymentID');
  const trxID = searchParams.get('trxID');
  const orderId = searchParams.get('orderId');
  const error = searchParams.get('error');

  const getStatusConfig = () => {
    switch (status) {
      case 'success':
        return {
          icon: CheckCircle2,
          iconColor: 'text-green-500',
          bgColor: 'bg-green-50',
          borderColor: 'border-green-200',
          title: 'Payment Successful!',
          description: 'Your payment has been processed successfully.',
        };
      case 'failed':
      case 'failure':
        return {
          icon: XCircle,
          iconColor: 'text-red-500',
          bgColor: 'bg-red-50',
          borderColor: 'border-red-200',
          title: 'Payment Failed',
          description: error || 'Your payment could not be processed. Please try again.',
        };
      case 'cancelled':
      case 'cancel':
        return {
          icon: AlertCircle,
          iconColor: 'text-yellow-500',
          bgColor: 'bg-yellow-50',
          borderColor: 'border-yellow-200',
          title: 'Payment Cancelled',
          description: 'You cancelled the payment. Your order is still pending.',
        };
      default:
        return {
          icon: AlertCircle,
          iconColor: 'text-gray-500',
          bgColor: 'bg-gray-50',
          borderColor: 'border-gray-200',
          title: 'Something Went Wrong',
          description: error || 'An unexpected error occurred during payment.',
        };
    }
  };

  const config = getStatusConfig();
  const StatusIcon = config.icon;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-gray-50 to-gray-100 p-4">
      <Card className={`w-full max-w-md ${config.borderColor} border-2`}>
        <CardHeader className={`${config.bgColor} rounded-t-lg text-center`}>
          <div className="flex justify-center mb-4">
            <div className={`p-4 rounded-full ${config.bgColor}`}>
              <StatusIcon className={`h-16 w-16 ${config.iconColor}`} />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold">{config.title}</CardTitle>
          <CardDescription className="text-base mt-2">
            {config.description}
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-6">
          <div className="space-y-4">
            {paymentID && (
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-sm text-muted-foreground">Payment ID</span>
                <span className="text-sm font-medium font-mono">{paymentID}</span>
              </div>
            )}
            
            {trxID && (
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-sm text-muted-foreground">Transaction ID</span>
                <span className="text-sm font-medium font-mono text-green-600">{trxID}</span>
              </div>
            )}
            
            {orderId && (
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-sm text-muted-foreground">Order ID</span>
                <span className="text-sm font-medium font-mono">{orderId}</span>
              </div>
            )}

            {status === 'success' && (
              <div className="mt-4 p-4 bg-green-50 rounded-lg">
                <p className="text-sm text-green-700 text-center">
                  ✅ A confirmation email will be sent to your registered email address.
                </p>
              </div>
            )}
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-3 pt-2">
          {status === 'success' ? (
            <>
              {orderId && (
                <Button asChild className="w-full">
                  <Link href={`/orders/${orderId}`}>
                    View Order Details
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              )}
              <Button asChild variant="outline" className="w-full">
                <Link href="/">
                  <Home className="mr-2 h-4 w-4" />
                  Continue Shopping
                </Link>
              </Button>
            </>
          ) : (
            <>
              <Button asChild className="w-full">
                <Link href="/checkout">
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Try Again
                </Link>
              </Button>
              <Button asChild variant="outline" className="w-full">
                <Link href="/">
                  <Home className="mr-2 h-4 w-4" />
                  Return to Home
                </Link>
              </Button>
            </>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}

// Loading fallback
function LoadingState() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-gray-50 to-gray-100">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="animate-pulse">
            <div className="mx-auto h-16 w-16 rounded-full bg-gray-200 mb-4" />
            <div className="h-6 bg-gray-200 rounded w-3/4 mx-auto mb-2" />
            <div className="h-4 bg-gray-200 rounded w-1/2 mx-auto" />
          </div>
        </CardHeader>
      </Card>
    </div>
  );
}

export default function PaymentResultPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <PaymentResultContent />
    </Suspense>
  );
}
