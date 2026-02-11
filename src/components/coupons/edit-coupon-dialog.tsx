'use client';

import { useState, useEffect } from 'react';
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

interface Coupon {
  id: string;
  code: string;
  name: string;
  description?: string;
  type: 'percentage' | 'fixed';
  value: number;
  minPurchase?: number;
  maxDiscount?: number;
  usageLimit?: number;
  expiresAt?: string;
  active: boolean;
}

interface EditCouponDialogProps {
  coupon: Coupon | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function EditCouponDialog({
  coupon,
  open,
  onOpenChange,
  onSuccess,
}: EditCouponDialogProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<'percentage' | 'fixed'>('percentage');
  const [value, setValue] = useState('');
  const [minPurchase, setMinPurchase] = useState('');
  const [maxDiscount, setMaxDiscount] = useState('');
  const [usageLimit, setUsageLimit] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Initialize form with coupon data when dialog opens
  useEffect(() => {
    if (open && coupon) {
      setName(coupon.name || '');
      setDescription(coupon.description || '');
      setType(coupon.type as 'percentage' | 'fixed');
      setValue(coupon.value?.toString() || '');
      setMinPurchase(coupon.minPurchase?.toString() || '');
      setMaxDiscount(coupon.maxDiscount?.toString() || '');
      setUsageLimit(coupon.usageLimit?.toString() || '');
      setExpiresAt(
        coupon.expiresAt
          ? new Date(coupon.expiresAt).toISOString().split('T')[0]
          : ''
      );
      setIsActive(coupon.active);
    }
  }, [open, coupon]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!coupon) {
      toast.error('No coupon selected');
      return;
    }

    if (!name.trim()) {
      toast.error('Coupon name is required');
      return;
    }

    if (!value) {
      toast.error('Discount value is required');
      return;
    }

    setIsSaving(true);

    try {
      const response = await fetch(`/api/coupons/${coupon.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description: description || undefined,
          type: type.toUpperCase(),
          value: parseFloat(value),
          minOrderAmount: minPurchase ? parseFloat(minPurchase) : undefined,
          maxDiscountAmount: maxDiscount ? parseFloat(maxDiscount) : undefined,
          maxUses: usageLimit ? parseInt(usageLimit) : undefined,
          expiresAt: expiresAt || undefined,
          isActive,
        }),
      });

      if (!response.ok) {
        let errorMessage = 'Failed to update coupon';
        try {
          const error = await response.json();
          errorMessage = error.error || error.message || errorMessage;
        } catch {
          errorMessage = `Server error: ${response.status} ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }

      toast.success('Coupon updated successfully!');
      onSuccess();
      onOpenChange(false);
    } catch (error) {
      console.error('Failed to update coupon:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to update coupon');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] flex flex-col">
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <DialogHeader>
            <DialogTitle>Edit Discount Coupon</DialogTitle>
            <DialogDescription>
              Update the details of your discount code
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4 overflow-y-auto flex-1">
            <div className="grid gap-2">
              <Label htmlFor="code">Coupon Code</Label>
              <Input
                id="code"
                value={coupon?.code || ''}
                disabled
                className="font-mono bg-muted"
              />
              <p className="text-xs text-muted-foreground">
                Coupon code cannot be changed
              </p>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="name">Coupon Name *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Summer Sale"
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional description for internal use"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="type">Discount Type *</Label>
                <Select value={type} onValueChange={(v) => setType(v as 'percentage' | 'fixed')}>
                  <SelectTrigger id="type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentage">Percentage (%)</SelectItem>
                    <SelectItem value="fixed">Fixed Amount</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="value">Discount Value *</Label>
                <Input
                  id="value"
                  type="number"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder={type === 'percentage' ? '20' : '10.00'}
                  min="0"
                  step={type === 'percentage' ? '1' : '0.01'}
                  required
                />
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="minPurchase">Minimum Purchase Amount</Label>
              <Input
                id="minPurchase"
                type="number"
                value={minPurchase}
                onChange={(e) => setMinPurchase(e.target.value)}
                placeholder="0"
                min="0"
                step="0.01"
              />
              <p className="text-xs text-muted-foreground">
                Optional: Minimum order value to use this coupon
              </p>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="maxDiscount">Maximum Discount Amount</Label>
              <Input
                id="maxDiscount"
                type="number"
                value={maxDiscount}
                onChange={(e) => setMaxDiscount(e.target.value)}
                placeholder="0"
                min="0"
                step="0.01"
              />
              <p className="text-xs text-muted-foreground">
                Optional: Maximum discount value for this coupon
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
              />
              <p className="text-xs text-muted-foreground">
                Optional: Coupon will expire at end of this date
              </p>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isActive"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4"
              />
              <Label htmlFor="isActive" className="cursor-pointer">
                Coupon is active
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving || !name || !value}>
              {isSaving ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
