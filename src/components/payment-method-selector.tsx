// src/components/payment-method-selector.tsx
// Payment Method Selector Component - Choose between payment options
"use client";

import { useState } from 'react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { CreditCard, Building, Truck } from 'lucide-react';

// bKash Logo SVG
const BkashLogo = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 256 256" fill="none">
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

export type PaymentMethod = 'bkash' | 'card' | 'bank_transfer' | 'cod';

export interface PaymentMethodOption {
  id: PaymentMethod;
  name: string;
  description: string;
  icon: React.ReactNode;
  available: boolean;
  processingFee?: number;
}

export interface PaymentMethodSelectorProps {
  selectedMethod: PaymentMethod | null;
  onMethodChange: (method: PaymentMethod) => void;
  availableMethods?: PaymentMethod[];
  disabled?: boolean;
}

const defaultMethods: PaymentMethodOption[] = [
  {
    id: 'bkash',
    name: 'bKash',
    description: 'Pay securely with your bKash wallet',
    icon: <BkashLogo className="w-8 h-8" />,
    available: true,
    processingFee: 0,
  },
  {
    id: 'card',
    name: 'Credit/Debit Card',
    description: 'Visa, Mastercard, American Express',
    icon: <CreditCard className="w-8 h-8 text-blue-600" />,
    available: true,
    processingFee: 2.5,
  },
  {
    id: 'bank_transfer',
    name: 'Bank Transfer',
    description: 'Direct transfer to our bank account',
    icon: <Building className="w-8 h-8 text-gray-600" />,
    available: true,
    processingFee: 0,
  },
  {
    id: 'cod',
    name: 'Cash on Delivery',
    description: 'Pay when you receive your order',
    icon: <Truck className="w-8 h-8 text-green-600" />,
    available: true,
    processingFee: 20,
  },
];

export function PaymentMethodSelector({
  selectedMethod,
  onMethodChange,
  availableMethods = ['bkash', 'card', 'bank_transfer', 'cod'],
  disabled = false,
}: PaymentMethodSelectorProps) {
  const methods = defaultMethods.filter(m => availableMethods.includes(m.id));

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Payment Method</h3>
      
      <RadioGroup
        value={selectedMethod || ''}
        onValueChange={(value) => onMethodChange(value as PaymentMethod)}
        disabled={disabled}
        className="grid gap-3"
      >
        {methods.map((method) => (
          <Card 
            key={method.id}
            className={`
              cursor-pointer transition-all duration-200
              ${selectedMethod === method.id 
                ? 'ring-2 ring-primary border-primary' 
                : 'hover:border-gray-300'
              }
              ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
              ${!method.available ? 'opacity-40' : ''}
            `}
            onClick={() => !disabled && method.available && onMethodChange(method.id)}
          >
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <RadioGroupItem 
                  value={method.id} 
                  id={method.id}
                  disabled={disabled || !method.available}
                  className="mt-0"
                />
                <div className="flex-shrink-0">
                  {method.icon}
                </div>
                <div className="flex-1">
                  <Label 
                    htmlFor={method.id}
                    className="text-base font-medium cursor-pointer"
                  >
                    {method.name}
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    {method.description}
                  </p>
                </div>
                {method.processingFee !== undefined && method.processingFee > 0 && (
                  <div className="text-sm text-muted-foreground">
                    +৳{method.processingFee} fee
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </RadioGroup>

      {selectedMethod === 'bkash' && (
        <div className="p-4 bg-pink-50 border border-pink-200 rounded-lg">
          <div className="flex items-start gap-3">
            <BkashLogo className="w-6 h-6 flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-pink-900">bKash Payment</p>
              <p className="text-pink-700 mt-1">
                You will be redirected to bKash to complete your payment securely. 
                Enter your bKash wallet number, OTP, and PIN to confirm.
              </p>
            </div>
          </div>
        </div>
      )}

      {selectedMethod === 'cod' && (
        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <div className="flex items-start gap-3">
            <Truck className="w-6 h-6 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-yellow-900">Cash on Delivery</p>
              <p className="text-yellow-700 mt-1">
                Please keep the exact amount ready. A ৳20 convenience fee applies.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PaymentMethodSelector;
