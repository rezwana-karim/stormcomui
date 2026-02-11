'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';

interface CreateCouponDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  storeId?: string; // Made optional - will fetch first available store if not provided
}

export function CreateCouponDialog({
  open,
  onOpenChange,
  onSuccess,
  storeId: providedStoreId,
}: CreateCouponDialogProps) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [type, setType] = useState<'PERCENTAGE' | 'FIXED'>('PERCENTAGE');
  const [value, setValue] = useState('');
  const [minPurchase, setMinPurchase] = useState('');
  const [usageLimit, setUsageLimit] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [storeId, setStoreId] = useState<string | null>(providedStoreId || null);
  const [isLoadingStore, setIsLoadingStore] = useState(!providedStoreId);

  // Fetch first available store if not provided
  const fetchFirstStore = useCallback(async () => {
    setIsLoadingStore(true);
    try {
      const response = await fetch('/api/stores?perPage=1');
      if (!response.ok) throw new Error('Failed to fetch stores');
      
      const data = await response.json();
      const stores = data.data || [];
      
      if (stores.length > 0) {
        setStoreId(stores[0].id);
      } else {
        toast.error('No stores available. Please create a store first.');
        onOpenChange(false);
      }
    } catch (error) {
      console.error('Failed to fetch stores:', error);
      toast.error('Failed to load store information');
      onOpenChange(false);
    } finally {
      setIsLoadingStore(false);
    }
  }, [onOpenChange]);

  useEffect(() => {
    if (open && !providedStoreId && !storeId) {
      fetchFirstStore();
    }
  }, [open, providedStoreId, storeId, fetchFirstStore]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!storeId) {
      toast.error('No store selected. Please try again.');
      return;
    }

    if (!code.trim()) {
      toast.error('Coupon code is required');
      return;
    }

    if (!value) {
      toast.error('Discount value is required');
      return;
    }
    
    setIsSaving(true);

    try {
      const response = await fetch('/api/coupons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          storeId,
          code: code.toUpperCase(),
          name: name || code.toUpperCase(),
          type,
          value: parseFloat(value),
          minOrderAmount: minPurchase ? parseFloat(minPurchase) : undefined,
          maxUses: usageLimit ? parseInt(usageLimit) : undefined,
          expiresAt: expiresAt || undefined,
        }),
      });

      if (!response.ok) {
        let errorMessage = 'Failed to create coupon';
        try {
          const error = await response.json();
          errorMessage = error.error || error.message || errorMessage;
        } catch {
          errorMessage = `Server error: ${response.status} ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }

      toast.success('Coupon created successfully!');
      onSuccess();
      onOpenChange(false);
      
      // Reset form
      setCode('');
      setName('');
      setValue('');
      setMinPurchase('');
      setUsageLimit('');
      setExpiresAt('');
    } catch (error) {
      console.error('Failed to create coupon:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to create coupon');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Create Discount Coupon</DialogTitle>
            <DialogDescription>
              Create a new discount code for your customers
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="code">Coupon Code *</Label>
              <Input
                id="code"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="SAVE20"
                required
                className="font-mono"
              />
              <p className="text-xs text-muted-foreground">
                Use uppercase letters and numbers (e.g., SAVE20, FREESHIP)
              </p>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="name">Coupon Name (optional)</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Save 20% Off"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="type">Discount Type *</Label>
              <Select value={type} onValueChange={(v) => setType(v as typeof type)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PERCENTAGE">Percentage Off</SelectItem>
                  <SelectItem value="FIXED">Fixed Amount Off</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="value">
                {type === 'PERCENTAGE' ? 'Percentage (%)' : 'Amount (\u09f3)'} *
              </Label>
              <Input
                id="value"
                type="number"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={type === 'PERCENTAGE' ? '20' : '100'}
                min="0"
                step={type === 'PERCENTAGE' ? '1' : '0.01'}
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="minPurchase">Minimum Purchase (\u09f3)</Label>
              <Input
                id="minPurchase"
                type="number"
                value={minPurchase}
                onChange={(e) => setMinPurchase(e.target.value)}
                placeholder="500"
                min="0"
                step="0.01"
              />
              <p className="text-xs text-muted-foreground">
                Optional: Minimum order value to use this coupon
              </p>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="usageLimit">Usage Limit</Label>
              <Input
                id="usageLimit"
                type="number"
                value={usageLimit}
                onChange={(e) => setUsageLimit(e.target.value)}
                placeholder="1000"
                min="1"
              />
              <p className="text-xs text-muted-foreground">
                Optional: Maximum number of times this coupon can be used
              </p>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="expiresAt">Expiration Date</Label>
              <Input
                id="expiresAt"
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
              />
              <p className="text-xs text-muted-foreground">
                Optional: Coupon will expire at end of this date
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSaving || isLoadingStore}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving || isLoadingStore || !code || !value || !storeId}>
              {isLoadingStore ? 'Loading...' : isSaving ? 'Creating...' : 'Create Coupon'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
