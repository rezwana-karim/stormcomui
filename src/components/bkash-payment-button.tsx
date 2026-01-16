// src/components/bkash-payment-button.tsx
// bKash Payment Button Component - Initiates bKash checkout flow
"use client";

import { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

// bKash logo as inline SVG
const BkashLogo = () => (
  <svg 
    width="20" 
    height="20" 
    viewBox="0 0 256 256" 
    className="mr-2"
    fill="none"
  >
    <rect width="256" height="256" rx="28" fill="#E2136E"/>
    <path 
      d="M128 40C81.6 40 44 77.6 44 124s37.6 84 84 84 84-37.6 84-84-37.6-84-84-84zm0 148c-35.3 0-64-28.7-64-64s28.7-64 64-64 64 28.7 64 64-28.7 64-64 64z" 
      fill="white"
    />
    <path 
      d="M128 80c-24.3 0-44 19.7-44 44s19.7 44 44 44 44-19.7 44-44-19.7-44-44-44zm0 68c-13.3 0-24-10.7-24-24s10.7-24 24-24 24 10.7 24 24-10.7 24-24 24z" 
      fill="white"
    />
  </svg>
);

export interface BkashPaymentButtonProps {
  storeId: string;
  orderId: string;
  amount: number;
  payerReference?: string;
  disabled?: boolean;
  className?: string;
  onPaymentInitiated?: (paymentId: string, bkashUrl: string) => void;
  onPaymentError?: (error: string) => void;
}

export function BkashPaymentButton({
  storeId,
  orderId,
  amount,
  payerReference,
  disabled = false,
  className = '',
  onPaymentInitiated,
  onPaymentError,
}: BkashPaymentButtonProps) {
  const [isLoading, setIsLoading] = useState(false);

  const handlePayment = useCallback(async () => {
    if (isLoading || disabled) return;

    setIsLoading(true);
    
    try {
      const response = await fetch('/api/bkash/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          storeId,
          orderId,
          amount,
          payerReference,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        const errorMessage = data.error || data.message || 'Failed to initiate payment';
        throw new Error(errorMessage);
      }

      // Success - callback and redirect
      if (onPaymentInitiated) {
        onPaymentInitiated(data.paymentID, data.bkashURL);
      }

      toast.success('Redirecting to bKash...', {
        description: 'You will be redirected to complete payment',
      });

      // Redirect to bKash checkout page
      window.location.href = data.bkashURL;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Payment initiation failed';
      
      toast.error('Payment Error', {
        description: errorMessage,
      });

      if (onPaymentError) {
        onPaymentError(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  }, [storeId, orderId, amount, payerReference, isLoading, disabled, onPaymentInitiated, onPaymentError]);

  return (
    <Button
      onClick={handlePayment}
      disabled={isLoading || disabled}
      className={`bg-[#E2136E] hover:bg-[#C91162] text-white font-medium ${className}`}
      size="lg"
    >
      {isLoading ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Processing...
        </>
      ) : (
        <>
          <BkashLogo />
          Pay ৳{amount.toLocaleString('en-BD')} with bKash
        </>
      )}
    </Button>
  );
}

// Alternative button for payment method selection
export interface BkashPaymentOptionProps {
  selected?: boolean;
  onSelect?: () => void;
  disabled?: boolean;
}

export function BkashPaymentOption({ 
  selected = false, 
  onSelect, 
  disabled = false 
}: BkashPaymentOptionProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      className={`
        w-full p-4 rounded-lg border-2 transition-all duration-200
        flex items-center gap-3
        ${selected 
          ? 'border-[#E2136E] bg-pink-50' 
          : 'border-gray-200 hover:border-gray-300 bg-white'
        }
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
      `}
    >
      <div className="flex-shrink-0">
        <div className="w-12 h-12 rounded-lg bg-[#E2136E] flex items-center justify-center">
          <svg width="24" height="24" viewBox="0 0 256 256" fill="none">
            <path 
              d="M128 40C81.6 40 44 77.6 44 124s37.6 84 84 84 84-37.6 84-84-37.6-84-84-84zm0 148c-35.3 0-64-28.7-64-64s28.7-64 64-64 64 28.7 64 64-28.7 64-64 64z" 
              fill="white"
            />
          </svg>
        </div>
      </div>
      <div className="flex-1 text-left">
        <div className="font-medium text-gray-900">bKash</div>
        <div className="text-sm text-gray-500">Pay with your bKash wallet</div>
      </div>
      <div className={`
        w-5 h-5 rounded-full border-2
        ${selected 
          ? 'border-[#E2136E] bg-[#E2136E]' 
          : 'border-gray-300'
        }
        flex items-center justify-center
      `}>
        {selected && (
          <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
          </svg>
        )}
      </div>
    </button>
  );
}
