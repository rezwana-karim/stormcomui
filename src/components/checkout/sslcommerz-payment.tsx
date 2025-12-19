/**
 * SSLCommerz Payment Button Component
 * Displays SSLCommerz payment option in checkout
 */

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CreditCard, Loader2 } from 'lucide-react';

interface SSLCommerzPaymentProps {
  orderId: string;
  amount: number;
  currency: string;
  customerEmail: string;
  customerName: string;
  customerPhone?: string;
  organizationId: string;
  storeId: string;
  onSuccess?: () => void;
  onError?: (error: string) => void;
}

export function SSLCommerzPayment({
  orderId,
  amount,
  currency,
  customerEmail,
  customerName,
  customerPhone,
  organizationId,
  storeId,
  onSuccess,
  onError,
}: SSLCommerzPaymentProps) {
  const [isProcessing, setIsProcessing] = useState(false);

  const handlePayment = async () => {
    try {
      setIsProcessing(true);

      // Call API to initiate SSLCommerz payment
      const response = await fetch('/api/payments/sslcommerz/initiate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          orderId,
          amount,
          currency,
          customerEmail,
          customerName,
          customerPhone,
          organizationId,
          storeId,
        }),
      });

      const result = await response.json();

      if (result.success && result.data.gatewayPageURL) {
        // Redirect to SSLCommerz payment gateway
        window.location.href = result.data.gatewayPageURL;
      } else {
        throw new Error(result.error?.message || 'Payment initialization failed');
      }
    } catch (error) {
      console.error('SSLCommerz payment error:', error);
      onError?.(error instanceof Error ? error.message : 'Payment failed');
      setIsProcessing(false);
    }
  };

  return (
    <Card className="p-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-red-500 to-orange-500">
              <CreditCard className="h-6 w-6 text-white" />
            </div>
            <div>
              <h3 className="font-semibold">SSLCommerz</h3>
              <p className="text-sm text-muted-foreground">
                Cards, Mobile Banking & More
              </p>
            </div>
          </div>
          <Badge variant="secondary">Secure</Badge>
        </div>

        <div className="space-y-2 text-sm text-muted-foreground">
          <p>✓ Visa, Mastercard, Amex</p>
          <p>✓ bKash, Nagad, Rocket</p>
          <p>✓ Mobile & Internet Banking</p>
        </div>

        <Button
          onClick={handlePayment}
          disabled={isProcessing}
          className="w-full"
          size="lg"
        >
          {isProcessing ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              Pay {currency} {(amount / 100).toFixed(2)} with SSLCommerz
            </>
          )}
        </Button>

        <p className="text-center text-xs text-muted-foreground">
          Secured by SSLCommerz Payment Gateway
        </p>
      </div>
    </Card>
  );
}
