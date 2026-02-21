// src/app/track/page.tsx
// Order tracking form - search by order number or phone

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Package, Search, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function TrackOrderPage() {
  const router = useRouter();
  const [trackingInput, setTrackingInput] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();

    const input = trackingInput.trim();
    if (!input) {
      toast.error('Please enter an order number or phone number');
      return;
    }

    setIsSearching(true);

    try {
      // Call API to search for order
      const response = await fetch('/api/orders/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ query: input }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Order not found');
      }

      const data = await response.json();
      
      // Redirect to order tracking page with order ID
      router.push(`/track/order/${data.orderId}`);
    } catch (error) {
      console.error('Search error:', error);
      toast.error(
        error instanceof Error ? error.message : 'Order not found. Please check your order number or phone number.'
      );
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="container max-w-2xl py-8 px-4">
      <div className="mb-8 text-center">
        <div className="flex justify-center mb-4">
          <div className="p-3 rounded-full bg-primary/10">
            <Package className="h-8 w-8 text-primary" />
          </div>
        </div>
        <h1 className="text-3xl font-bold mb-2">Track Your Order</h1>
        <p className="text-muted-foreground">
          Enter your order number or phone number to track your delivery
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Order Tracking</CardTitle>
          <CardDescription>
            You can track your order using either your order number (e.g., ORD-20240206-1234) or the phone number you used when placing the order
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSearch} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="tracking-input">
                Order Number or Phone Number
              </Label>
              <Input
                id="tracking-input"
                type="text"
                placeholder="ORD-20240206-1234 or +8801234567890"
                value={trackingInput}
                onChange={(e) => setTrackingInput(e.target.value)}
                disabled={isSearching}
                className="text-base"
              />
              <p className="text-xs text-muted-foreground">
                Examples: ORD-20240206-1234 or +8801234567890
              </p>
            </div>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              disabled={isSearching || !trackingInput.trim()}
            >
              {isSearching ? (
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
        </CardContent>
      </Card>

      {/* Help Section */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="text-lg">Need Help?</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>
            <strong>Order Number:</strong> You can find your order number in the confirmation email sent after placing your order.
          </p>
          <p>
            <strong>Phone Number:</strong> Use the same phone number you provided during checkout.
          </p>
          <p>
            <strong>Unable to track?</strong> Contact customer support with your order details.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
