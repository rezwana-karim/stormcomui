/**
 * bKash Payment Button Component
 * 
 * Displays a branded bKash payment button that initiates the payment flow
 * Handles loading states and error messaging
 */

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';

interface BkashPaymentButtonProps {
  orderId: string;
  amount: number;
  disabled?: boolean;
  className?: string;
  onError?: (error: string) => void;
}

export function BkashPaymentButton({ 
  orderId, 
  amount, 
  disabled,
  className,
  onError 
}: BkashPaymentButtonProps) {
  const [loading, setLoading] = useState(false);

  const handlePayment = async () => {
    setLoading(true);

    try {
      const response = await fetch('/api/payments/bkash/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create payment');
      }

      const { bkashURL } = await response.json();

      // Redirect to bKash payment page
      window.location.href = bkashURL;
    } catch (error: unknown) {
      console.error('bKash payment error:', error);
      const errorMessage = error instanceof Error ? error.message : 'An error occurred';
      
      if (onError) {
        onError(errorMessage);
      } else {
        alert(`Payment Error: ${errorMessage}`);
      }
      setLoading(false);
    }
  };

  return (
    <Button
      onClick={handlePayment}
      disabled={disabled || loading}
      className={className || "w-full bg-[#E2136E] hover:bg-[#C91160] text-white"}
    >
      {loading ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Processing...
        </>
      ) : (
        <>
          <svg 
            className="mr-2 h-5 w-5" 
            viewBox="0 0 24 24" 
            fill="currentColor"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z"/>
          </svg>
          Pay with bKash - ৳{amount.toFixed(2)}
        </>
      )}
    </Button>
  );
}
