'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Search, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useStoreUrl } from '@/components/storefront/store-url-provider';

interface OrderTrackingFormProps {
  storeSlug: string;
}

export function OrderTrackingForm({ storeSlug: _storeSlug }: OrderTrackingFormProps) {
  const router = useRouter();
  const { storeUrl, storeApiUrl } = useStoreUrl();
  const [orderNumber, setOrderNumber] = useState('');
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!orderNumber.trim() || !email.trim()) {
      toast.error('Please enter both order number and email');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(
        storeApiUrl(`/orders/track?orderNumber=${encodeURIComponent(orderNumber)}&email=${encodeURIComponent(email)}`)
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Order not found');
      }

      // Redirect to order details page with the order data in URL state
      router.push(storeUrl(`/orders/view?orderNumber=${encodeURIComponent(orderNumber)}&email=${encodeURIComponent(email)}`));
    } catch (error) {
      console.error('Order tracking error:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to find order. Please check your details and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Track Your Order</CardTitle>
        <CardDescription>
          Enter your order number and email to view your order status and download invoice
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="orderNumber">Order Number</Label>
            <Input
              id="orderNumber"
              placeholder="ORD-20260207-1234"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              required
              autoComplete="off"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              type="email"
              placeholder="your.email@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Searching...
              </>
            ) : (
              <>
                <Search className="mr-2 h-4 w-4" />
                Track Order
              </>
            )}
          </Button>
        </form>

        <div className="mt-6 pt-6 border-t">
          <p className="text-sm text-muted-foreground text-center">
            You can find your order number in the confirmation email we sent you.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
