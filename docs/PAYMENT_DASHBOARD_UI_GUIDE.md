# Payment Dashboard UI Guide
## StormComUI Multi-Vendor SaaS Platform

**Last Updated**: December 20, 2025  
**Version**: 1.0

---

## 📋 Overview

This guide outlines the UI components needed for payment gateway integration across three user roles:
1. **Vendors** (Store Owners) - Manage payment settings, view transactions
2. **Customers** - Complete checkout, view order payment status
3. **Super Admins** - Monitor platform revenue, manage payouts

---

## 🏪 Vendor Dashboard Components

### 1. Payment Settings Page
**Location**: `/dashboard/settings/payments`

#### Layout
```
┌─────────────────────────────────────────────────────────────┐
│  Payment Settings                                            │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ ⚡ Stripe Integration                   [Toggle ON] │  │
│  ├──────────────────────────────────────────────────────┤  │
│  │ Status: Connected ✅                                 │  │
│  │ Account: vendor@store.com                            │  │
│  │ Test Mode: ON                                        │  │
│  │                                                       │  │
│  │ [Configure Settings] [Disconnect]                    │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ 💳 bKash Payment                       [Toggle OFF] │  │
│  ├──────────────────────────────────────────────────────┤  │
│  │ Status: Not configured                               │  │
│  │                                                       │  │
│  │ [Connect bKash Account]                              │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ 📱 Nagad Payment                       [Toggle OFF] │  │
│  ├──────────────────────────────────────────────────────┤  │
│  │ Status: Not configured                               │  │
│  │                                                       │  │
│  │ [Connect Nagad Account]                              │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ 💵 Cash on Delivery                    [Toggle ON]  │  │
│  ├──────────────────────────────────────────────────────┤  │
│  │ Status: Active ✅                                    │  │
│  │ Fee: Free                                            │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

#### Component Structure
```typescript
// File: src/components/dashboard/payment-settings.tsx
'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface PaymentGatewayCardProps {
  name: string;
  icon: React.ReactNode;
  isConnected: boolean;
  isActive: boolean;
  onToggle: (active: boolean) => void;
  onConfigure?: () => void;
  onDisconnect?: () => void;
}

export function PaymentGatewayCard({
  name,
  icon,
  isConnected,
  isActive,
  onToggle,
  onConfigure,
  onDisconnect,
}: PaymentGatewayCardProps) {
  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          {icon}
          <h3 className="text-lg font-semibold">{name}</h3>
        </div>
        <Switch checked={isActive} onCheckedChange={onToggle} disabled={!isConnected} />
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Status:</span>
          {isConnected ? (
            <Badge variant="success">Connected ✅</Badge>
          ) : (
            <Badge variant="secondary">Not configured</Badge>
          )}
        </div>

        {isConnected && (
          <div className="flex gap-2">
            {onConfigure && (
              <Button variant="outline" size="sm" onClick={onConfigure}>
                Configure Settings
              </Button>
            )}
            {onDisconnect && (
              <Button variant="destructive" size="sm" onClick={onDisconnect}>
                Disconnect
              </Button>
            )}
          </div>
        )}

        {!isConnected && (
          <Button className="w-full" onClick={onConfigure}>
            Connect {name}
          </Button>
        )}
      </div>
    </Card>
  );
}
```

### 2. Transaction History Page
**Location**: `/dashboard/transactions`

#### Layout
```
┌─────────────────────────────────────────────────────────────┐
│  Transactions                                                │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  [Search...] [Filter: All ▼] [Gateway: All ▼] [Export CSV] │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ Date       | Order  | Customer    | Gateway | Amount │  │
│  ├──────────────────────────────────────────────────────┤  │
│  │ Dec 20 '25 | #1234  | John Doe    | Stripe  | $50.00 │  │
│  │ Status: Paid ✅              Platform Fee: $1.50     │  │
│  │                                                       │  │
│  │ Dec 19 '25 | #1233  | Jane Smith  | bKash   | ৳2,000 │  │
│  │ Status: Paid ✅              Platform Fee: ৳60       │  │
│  │                                                       │  │
│  │ Dec 18 '25 | #1232  | Bob Johnson | COD     | ৳1,500 │  │
│  │ Status: Pending 🕐           Platform Fee: ৳45       │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  [← Previous] Page 1 of 10 [Next →]                         │
└─────────────────────────────────────────────────────────────┘
```

#### Data Table Component
```typescript
// File: src/components/dashboard/transaction-table.tsx
'use client';

import { DataTable } from '@/components/ui/data-table';
import { Badge } from '@/components/ui/badge';
import { formatCurrency } from '@/lib/utils';

export function TransactionTable({ transactions }: { transactions: any[] }) {
  const columns = [
    {
      accessorKey: 'createdAt',
      header: 'Date',
      cell: ({ row }) => formatDate(row.getValue('createdAt')),
    },
    {
      accessorKey: 'orderNumber',
      header: 'Order',
      cell: ({ row }) => (
        <a href={`/orders/${row.original.id}`} className="text-blue-600 hover:underline">
          #{row.getValue('orderNumber')}
        </a>
      ),
    },
    {
      accessorKey: 'customerEmail',
      header: 'Customer',
    },
    {
      accessorKey: 'paymentGateway',
      header: 'Gateway',
      cell: ({ row }) => (
        <Badge variant="outline">{row.getValue('paymentGateway')}</Badge>
      ),
    },
    {
      accessorKey: 'totalAmount',
      header: 'Amount',
      cell: ({ row }) => formatCurrency(row.getValue('totalAmount'), row.original.currency),
    },
    {
      accessorKey: 'paymentStatus',
      header: 'Status',
      cell: ({ row }) => {
        const status = row.getValue('paymentStatus') as string;
        return (
          <Badge
            variant={
              status === 'PAID' ? 'success' :
              status === 'PENDING' ? 'warning' :
              'destructive'
            }
          >
            {status}
          </Badge>
        );
      },
    },
  ];

  return <DataTable columns={columns} data={transactions} />;
}
```

### 3. Payout Dashboard
**Location**: `/dashboard/payouts`

#### Layout
```
┌─────────────────────────────────────────────────────────────┐
│  Vendor Payouts                                              │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ Current Period (Dec 1-20)                            │  │
│  ├──────────────────────────────────────────────────────┤  │
│  │ Gross Revenue:        ৳50,000                        │  │
│  │ Platform Fee (3%):    -৳1,500                        │  │
│  │ Gateway Fees:         -৳925                          │  │
│  │ ──────────────────────────────                       │  │
│  │ Net Payout:           ৳47,575                        │  │
│  │                                                       │  │
│  │ Payout Date: Jan 1, 2026                             │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  Payment Method                                              │
│  ○ Bank Transfer                                            │
│  ● bKash (01712-345678)                                     │
│  ○ Nagad                                                    │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ Payout History                                        │  │
│  ├──────────────────────────────────────────────────────┤  │
│  │ Nov 2025 | ৳42,300 | Paid on Dec 1 ✅               │  │
│  │ Oct 2025 | ৳38,900 | Paid on Nov 1 ✅               │  │
│  │ Sep 2025 | ৳35,200 | Paid on Oct 1 ✅               │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### 4. Payment Analytics Dashboard
**Location**: `/dashboard/analytics/payments`

#### Key Metrics Cards
```
┌─────────────────────────────────────────────────────────────┐
│  Payment Analytics                                           │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐           │
│  │ Total Sales │ │ Success Rate│ │ Avg. Order  │           │
│  │ ৳1,25,000   │ │ 98.5%       │ │ ৳2,500      │           │
│  │ +15% ↑      │ │ +2.1% ↑     │ │ -5% ↓       │           │
│  └─────────────┘ └─────────────┘ └─────────────┘           │
│                                                              │
│  Payment Method Distribution                                 │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ 📊 Pie Chart                                         │  │
│  │ • bKash: 45%                                         │  │
│  │ • Stripe: 30%                                        │  │
│  │ • COD: 20%                                           │  │
│  │ • Nagad: 5%                                          │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  Revenue Trend (Last 30 Days)                                │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ 📈 Line Chart                                        │  │
│  │ [Chart showing daily revenue]                        │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

---

## 🛒 Customer-Facing Components

### 1. Checkout Page Payment Section
**Location**: `/store/[storeSlug]/checkout`

#### Layout
```
┌─────────────────────────────────────────────────────────────┐
│  Checkout                                                    │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  1. Customer Information ✅                                  │
│  2. Shipping Address ✅                                      │
│  3. Payment Method                                          │
│                                                              │
│  Select Payment Method:                                      │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ ○ Credit/Debit Card (Stripe)                         │  │
│  │   💳 Secure payment via Stripe                       │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ ● bKash                                              │  │
│  │   📱 Pay with your bKash account                     │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ ○ Nagad                                              │  │
│  │   📱 Pay with Nagad mobile banking                   │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ ○ Cash on Delivery                                   │  │
│  │   💵 Pay when you receive the order                  │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  Order Summary:                                              │
│  Subtotal:       ৳2,500                                      │
│  Shipping:       ৳100                                        │
│  Total:          ৳2,600                                      │
│                                                              │
│  [Place Order - ৳2,600]                                      │
└─────────────────────────────────────────────────────────────┘
```

#### Payment Method Selector Component
```typescript
// File: src/components/checkout/payment-method-selector.tsx
'use client';

import { useState } from 'react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { CreditCard, Smartphone, Banknote } from 'lucide-react';

interface PaymentMethod {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  gateway: string;
}

export function PaymentMethodSelector({
  methods,
  selectedMethod,
  onSelect,
}: {
  methods: PaymentMethod[];
  selectedMethod: string;
  onSelect: (methodId: string) => void;
}) {
  return (
    <RadioGroup value={selectedMethod} onValueChange={onSelect}>
      <div className="space-y-3">
        {methods.map((method) => (
          <Card
            key={method.id}
            className={`p-4 cursor-pointer transition-colors ${
              selectedMethod === method.id
                ? 'border-primary bg-primary/5'
                : 'hover:border-gray-300'
            }`}
            onClick={() => onSelect(method.id)}
          >
            <div className="flex items-center space-x-3">
              <RadioGroupItem value={method.id} id={method.id} />
              <div className="flex items-center gap-3 flex-1">
                <div className="text-2xl">{method.icon}</div>
                <div>
                  <Label htmlFor={method.id} className="text-base font-medium cursor-pointer">
                    {method.name}
                  </Label>
                  <p className="text-sm text-muted-foreground">{method.description}</p>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </RadioGroup>
  );
}
```

### 2. Stripe Card Payment Form
**Location**: Embedded in checkout

```typescript
// File: src/components/checkout/stripe-payment-form.tsx
'use client';

import { useState } from 'react';
import { useStripe, useElements, PaymentElement } from '@stripe/react-stripe-js';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2 } from 'lucide-react';

export function StripePaymentForm({ orderId }: { orderId: string }) {
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) return;

    setIsProcessing(true);
    setErrorMessage(null);

    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/orders/${orderId}/success`,
      },
    });

    if (error) {
      setErrorMessage(error.message || 'Payment failed. Please try again.');
      setIsProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <PaymentElement />
      
      {errorMessage && (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}

      <Button
        type="submit"
        className="w-full"
        disabled={!stripe || isProcessing}
      >
        {isProcessing ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Processing...
          </>
        ) : (
          `Pay Now`
        )}
      </Button>

      <p className="text-xs text-center text-muted-foreground">
        Secured by Stripe. Your payment information is encrypted.
      </p>
    </form>
  );
}
```

### 3. Order Payment Status
**Location**: `/orders/[orderId]`

```
┌─────────────────────────────────────────────────────────────┐
│  Order #12345                                                │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  Payment Status: Paid ✅                                     │
│  Payment Method: bKash                                       │
│  Transaction ID: BKASH-XYZ123                                │
│  Amount Paid: ৳2,600                                         │
│  Payment Date: Dec 20, 2025 at 3:45 PM                       │
│                                                              │
│  [Download Receipt] [Contact Support]                        │
└─────────────────────────────────────────────────────────────┘
```

### 4. Payment Success Page
**Location**: `/orders/[orderId]/success`

```
┌─────────────────────────────────────────────────────────────┐
│                                                              │
│              ✅ Payment Successful!                          │
│                                                              │
│  Your order #12345 has been confirmed.                      │
│  You will receive an email confirmation shortly.            │
│                                                              │
│  Order Details:                                              │
│  Total Paid: ৳2,600                                          │
│  Payment Method: bKash                                       │
│  Transaction ID: BKASH-XYZ123                                │
│                                                              │
│  Estimated Delivery: Dec 25-27, 2025                         │
│                                                              │
│  [View Order Details] [Continue Shopping]                   │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔐 Super Admin Components

### 1. Platform Revenue Dashboard
**Location**: `/admin/revenue`

#### Layout
```
┌─────────────────────────────────────────────────────────────┐
│  Platform Revenue                                            │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐           │
│  │ This Month  │ │ Total Fees  │ │ Pending     │           │
│  │ ৳2,45,000   │ │ ৳7,350      │ │ ৳45,000     │           │
│  │ +22% ↑      │ │ 3% avg      │ │ 5 stores    │           │
│  └─────────────┘ └─────────────┘ └─────────────┘           │
│                                                              │
│  Top Performing Stores                                       │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ Store           | Revenue   | Fee    | Orders        │  │
│  ├──────────────────────────────────────────────────────┤  │
│  │ Fashion Hub     | ৳85,000   | ৳2,550 | 142           │  │
│  │ Tech Store BD   | ৳62,000   | ৳1,860 | 98            │  │
│  │ Home Decor      | ৳48,000   | ৳1,440 | 76            │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  Gateway Distribution                                        │
│  • Stripe:  40% (৳98,000)                                   │
│  • bKash:   35% (৳85,750)                                   │
│  • Nagad:   15% (৳36,750)                                   │
│  • COD:     10% (৳24,500)                                   │
└─────────────────────────────────────────────────────────────┘
```

### 2. Vendor Payout Management
**Location**: `/admin/payouts`

```
┌─────────────────────────────────────────────────────────────┐
│  Vendor Payouts                                              │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  [Filter: Pending ▼] [Date Range] [Export CSV]              │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ ☐ Store         | Period   | Amount  | Status        │  │
│  ├──────────────────────────────────────────────────────┤  │
│  │ ☐ Fashion Hub   | Nov 2025 | ৳42,300 | Pending       │  │
│  │   Method: bKash | Due: Dec 1                         │  │
│  │                                                       │  │
│  │ ☐ Tech Store BD | Nov 2025 | ৳38,900 | Pending       │  │
│  │   Method: Bank  | Due: Dec 1                         │  │
│  │                                                       │  │
│  │ ✅ Home Decor    | Oct 2025 | ৳35,200 | Paid (Nov 1)  │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  Selected: 2 stores (৳81,200 total)                         │
│  [Process Selected Payouts] [Mark as Paid]                  │
└─────────────────────────────────────────────────────────────┘
```

### 3. Payment Gateway Configuration
**Location**: `/admin/payment-gateways`

```
┌─────────────────────────────────────────────────────────────┐
│  Payment Gateway Configuration                               │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  Platform Default Settings                                   │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ Platform Fee: 3.0%                                    │  │
│  │ Fixed Fee: ৳0                                         │  │
│  │ Default Currency: BDT                                 │  │
│  │                                                       │  │
│  │ [Save Changes]                                        │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  Gateway API Credentials                                     │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ Stripe                                                │  │
│  │ API Key: sk_live_••••••••••••3456 ✅                 │  │
│  │ Webhook Secret: whsec_••••••••789 ✅                 │  │
│  │ [Test Connection]                                     │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ bKash                                                 │  │
│  │ App Key: ••••••••••••1234 ✅                         │  │
│  │ Username: merchant@store ✅                           │  │
│  │ Mode: Production                                      │  │
│  │ [Test Connection]                                     │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

---

## 🎨 UI Component Library

### shadcn-ui Components Needed

Already Available:
- ✅ `Button`
- ✅ `Card`
- ✅ `Badge`
- ✅ `RadioGroup`
- ✅ `Switch`
- ✅ `Table` / `DataTable`
- ✅ `Alert`
- ✅ `Dialog`

Need to Add:
```bash
npx shadcn@latest add progress
npx shadcn@latest add tooltip
npx shadcn@latest add skeleton
npx shadcn@latest add chart
```

### Custom Payment Components to Create

1. **`PaymentGatewayCard`** - Gateway configuration card
2. **`PaymentMethodSelector`** - Checkout payment selection
3. **`StripePaymentForm`** - Stripe Elements wrapper
4. **`BkashPaymentButton`** - bKash redirect button
5. **`TransactionStatusBadge`** - Color-coded status badges
6. **`PaymentAnalyticsChart`** - Revenue charts (using Recharts)
7. **`PayoutSummaryCard`** - Vendor payout summary

---

## 📱 Mobile Responsiveness

### Key Considerations
- All payment forms must be mobile-optimized
- Touch-friendly payment method selection (min 44px tap targets)
- bKash/Nagad redirect flows work on mobile browsers
- Payment success/failure pages mobile-first design

### Mobile Checkout Flow
```
┌─────────────────────┐
│ 🏪 Store Name       │
├─────────────────────┤
│ Checkout            │
│                     │
│ ✅ Customer Info    │
│ ✅ Shipping         │
│ 🔄 Payment          │
│                     │
│ [Payment Method]    │
│ ┌─────────────────┐ │
│ │ ● bKash 📱     │ │
│ └─────────────────┘ │
│ ┌─────────────────┐ │
│ │ ○ Stripe 💳    │ │
│ └─────────────────┘ │
│ ┌─────────────────┐ │
│ │ ○ COD 💵       │ │
│ └─────────────────┘ │
│                     │
│ Total: ৳2,600       │
│                     │
│ [Pay Now]           │
└─────────────────────┘
```

---

## 🔔 Notifications & Feedback

### Toast Notifications
```typescript
// Success
toast.success('Payment completed successfully!');

// Error
toast.error('Payment failed. Please try again.');

// Loading
toast.loading('Processing payment...');
```

### Email Notifications (using Resend)

**Payment Confirmation** (to customer)
```
Subject: Payment Received - Order #12345

Hi John,

Your payment of ৳2,600 has been received!

Order: #12345
Payment Method: bKash
Transaction ID: BKASH-XYZ123

Track your order: [Link]
```

**Payout Notification** (to vendor)
```
Subject: Payout Processed - ৳42,300

Hi Fashion Hub,

Your payout for November 2025 has been processed.

Amount: ৳42,300
Method: bKash (01712-345678)
Expected: Dec 1, 2025

View details: [Link]
```

---

## ✅ Implementation Checklist

### Phase 1: Vendor Dashboard (Week 9)
- [ ] Payment settings page
- [ ] Gateway connection flows
- [ ] Transaction history table
- [ ] Payout summary card

### Phase 2: Customer Checkout (Week 10)
- [ ] Payment method selector
- [ ] Stripe card form
- [ ] bKash redirect flow
- [ ] Payment success/failure pages

### Phase 3: Admin Dashboard (Week 11)
- [ ] Platform revenue analytics
- [ ] Vendor payout management
- [ ] Gateway configuration UI
- [ ] Export reports

### Phase 4: Polish (Week 12)
- [ ] Mobile optimization
- [ ] Loading states
- [ ] Error handling
- [ ] Email templates

---

**Next Steps**:
1. Review this guide with design team
2. Create Figma mockups (if needed)
3. Implement components incrementally
4. Test on mobile devices
5. Gather user feedback

---

**Document Owner**: StormCom UI/UX Team  
**Last Updated**: December 20, 2025  
**Version**: 1.0
