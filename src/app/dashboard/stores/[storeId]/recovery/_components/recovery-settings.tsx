'use client';

/**
 * Recovery Settings Component
 * 
 * Form for configuring vendor recovery settings.
 * Field names match VendorRecoveryConfig Prisma schema.
 * 
 * @module components/recovery-settings
 */

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Loader2, Save } from 'lucide-react';
import type { VendorRecoveryConfig } from '@prisma/client';

// ============================================================================
// Types & Validation - Matches VendorRecoveryConfig schema exactly
// ============================================================================

const settingsSchema = z.object({
  isEnabled: z.boolean(),
  enableMessenger: z.boolean(),
  enableEmail: z.boolean(),
  enableSms: z.boolean(),
  enableRetargeting: z.boolean(),
  abandonmentDelayMinutes: z.number().min(10).max(1440),
  firstReminderDelayMinutes: z.number().min(5).max(1440),
  secondReminderDelayMinutes: z.number().min(60).max(4320),
  maxRecoveryAttempts: z.number().min(1).max(5),
  enableDiscount: z.boolean(),
  discountType: z.enum(['PERCENTAGE', 'FIXED', 'FREE_SHIPPING']),
  discountValue: z.number().min(0).max(100),
  discountExpiryHours: z.number().min(1).max(168),
  tokenExpiryHours: z.number().min(1).max(168),
  maxMessagesPerDay: z.number().min(1).max(1000),
  maxMessagesPerUser: z.number().min(1).max(10),
  trackPixelEvents: z.boolean(),
});

type SettingsFormData = z.infer<typeof settingsSchema>;

interface RecoverySettingsProps {
  storeId: string;
  config: VendorRecoveryConfig | null;
  hasMessenger: boolean;
  onConfigUpdate: (config: VendorRecoveryConfig) => void;
}

// ============================================================================
// Default Values - Match Prisma schema defaults
// ============================================================================

const defaultValues: SettingsFormData = {
  isEnabled: false,
  enableMessenger: true,
  enableEmail: true,
  enableSms: false,
  enableRetargeting: true,
  abandonmentDelayMinutes: 30,
  firstReminderDelayMinutes: 60,
  secondReminderDelayMinutes: 1440,
  maxRecoveryAttempts: 2,
  enableDiscount: true,
  discountType: 'PERCENTAGE',
  discountValue: 10,
  discountExpiryHours: 24,
  tokenExpiryHours: 72,
  maxMessagesPerDay: 100,
  maxMessagesPerUser: 2,
  trackPixelEvents: true,
};

// ============================================================================
// Component
// ============================================================================

export function RecoverySettings({
  storeId,
  config,
  hasMessenger,
  onConfigUpdate,
}: RecoverySettingsProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<SettingsFormData>({
    resolver: zodResolver(settingsSchema),
    defaultValues: config
      ? {
          isEnabled: config.isEnabled,
          enableMessenger: config.enableMessenger,
          enableEmail: config.enableEmail,
          enableSms: config.enableSms,
          enableRetargeting: config.enableRetargeting,
          abandonmentDelayMinutes: config.abandonmentDelayMinutes,
          firstReminderDelayMinutes: config.firstReminderDelayMinutes,
          secondReminderDelayMinutes: config.secondReminderDelayMinutes,
          maxRecoveryAttempts: config.maxRecoveryAttempts,
          enableDiscount: config.enableDiscount,
          discountType: config.discountType,
          discountValue: config.discountValue,
          discountExpiryHours: config.discountExpiryHours,
          tokenExpiryHours: config.tokenExpiryHours,
          maxMessagesPerDay: config.maxMessagesPerDay,
          maxMessagesPerUser: config.maxMessagesPerUser,
          trackPixelEvents: config.trackPixelEvents,
        }
      : defaultValues,
  });

  const { register, handleSubmit, watch, setValue, formState: { errors } } = form;
  const watchEnableDiscount = watch('enableDiscount');

  const onSubmit = async (data: SettingsFormData) => {
    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/dashboard/${storeId}/recovery/config`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to save settings');
      }

      onConfigUpdate(result.data);
      
      // Show success message with warning if applicable
      if (result.warning) {
        toast.success('Settings saved successfully', {
          description: result.warning,
        });
      } else {
        toast.success('Settings saved successfully');
      }
    } catch (error) {
      console.error('Failed to save settings:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to save settings');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* General Settings */}
      <Card>
        <CardHeader>
          <CardTitle>General Settings</CardTitle>
          <CardDescription>
            Configure when carts are considered abandoned and recovery timing
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Enable Recovery */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="isEnabled">Enable Cart Recovery</Label>
              <p className="text-sm text-muted-foreground">
                Automatically send recovery messages for abandoned carts
              </p>
            </div>
            <Switch
              id="isEnabled"
              checked={watch('isEnabled')}
              onCheckedChange={(checked) => setValue('isEnabled', checked)}
            />
          </div>

          <Separator />

          {/* Abandonment Threshold */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="abandonmentDelayMinutes">
                Abandonment Delay (minutes)
              </Label>
              <Input
                id="abandonmentDelayMinutes"
                type="number"
                {...register('abandonmentDelayMinutes', { valueAsNumber: true })}
              />
              <p className="text-xs text-muted-foreground">
                Time after checkout start before cart is considered abandoned (10-1440)
              </p>
              {errors.abandonmentDelayMinutes && (
                <p className="text-xs text-destructive">
                  {errors.abandonmentDelayMinutes.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="maxRecoveryAttempts">Max Recovery Attempts</Label>
              <Select
                value={String(watch('maxRecoveryAttempts'))}
                onValueChange={(v) => setValue('maxRecoveryAttempts', parseInt(v))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n} {n === 1 ? 'attempt' : 'attempts'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Timing - only 2 reminders per schema */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="firstReminderDelayMinutes">1st Message Delay</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="firstReminderDelayMinutes"
                  type="number"
                  {...register('firstReminderDelayMinutes', { valueAsNumber: true })}
                />
                <span className="text-sm text-muted-foreground">min</span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="secondReminderDelayMinutes">2nd Message Delay</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="secondReminderDelayMinutes"
                  type="number"
                  {...register('secondReminderDelayMinutes', { valueAsNumber: true })}
                />
                <span className="text-sm text-muted-foreground">min</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Channel Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Recovery Channels</CardTitle>
          <CardDescription>
            Choose which channels to use for recovery messages
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Messenger */}
          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
              <Label>Facebook Messenger</Label>
              <p className="text-sm text-muted-foreground">
                Send recovery messages via Messenger
              </p>
              {!hasMessenger && (
                <p className="text-xs text-amber-600">
                  Connect Facebook to enable Messenger
                </p>
              )}
            </div>
            <Switch
              checked={watch('enableMessenger')}
              onCheckedChange={(checked) => setValue('enableMessenger', checked)}
              disabled={!hasMessenger}
            />
          </div>

          {/* Email */}
          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
              <Label>Email</Label>
              <p className="text-sm text-muted-foreground">
                Send recovery emails to customers
              </p>
            </div>
            <Switch
              checked={watch('enableEmail')}
              onCheckedChange={(checked) => setValue('enableEmail', checked)}
            />
          </div>

          {/* SMS */}
          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
              <Label>SMS</Label>
              <p className="text-sm text-muted-foreground">
                Send recovery SMS to customers
              </p>
            </div>
            <Switch
              checked={watch('enableSms')}
              onCheckedChange={(checked) => setValue('enableSms', checked)}
            />
          </div>

          {/* Retargeting */}
          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
              <Label>Meta Retargeting</Label>
              <p className="text-sm text-muted-foreground">
                Enable retargeting ads via Meta Pixel
              </p>
            </div>
            <Switch
              checked={watch('enableRetargeting')}
              onCheckedChange={(checked) => setValue('enableRetargeting', checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Discount Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Recovery Incentive</CardTitle>
          <CardDescription>
            Optionally offer a discount to encourage cart completion
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="enableDiscount">Enable Recovery Discount</Label>
              <p className="text-sm text-muted-foreground">
                Offer a discount in recovery messages
              </p>
            </div>
            <Switch
              id="enableDiscount"
              checked={watch('enableDiscount')}
              onCheckedChange={(checked) => setValue('enableDiscount', checked)}
            />
          </div>

          {watchEnableDiscount && (
            <>
              <Separator />
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="discountType">Discount Type</Label>
                  <Select
                    value={watch('discountType')}
                    onValueChange={(v) => setValue('discountType', v as 'PERCENTAGE' | 'FIXED' | 'FREE_SHIPPING')}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PERCENTAGE">Percentage (%)</SelectItem>
                      <SelectItem value="FIXED">Fixed Amount ($)</SelectItem>
                      <SelectItem value="FREE_SHIPPING">Free Shipping</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="discountValue">Discount Value</Label>
                  <Input
                    id="discountValue"
                    type="number"
                    step="0.01"
                    {...register('discountValue', { valueAsNumber: true })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="discountExpiryHours">Discount Expiry (hours)</Label>
                  <Input
                    id="discountExpiryHours"
                    type="number"
                    {...register('discountExpiryHours', { valueAsNumber: true })}
                  />
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Rate Limiting & Token Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Rate Limiting & Security</CardTitle>
          <CardDescription>
            Control message frequency and token expiry
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="tokenExpiryHours">Token Expiry (hours)</Label>
              <Input
                id="tokenExpiryHours"
                type="number"
                {...register('tokenExpiryHours', { valueAsNumber: true })}
              />
              <p className="text-xs text-muted-foreground">
                How long recovery links are valid
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="maxMessagesPerDay">Max Messages/Day</Label>
              <Input
                id="maxMessagesPerDay"
                type="number"
                {...register('maxMessagesPerDay', { valueAsNumber: true })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="maxMessagesPerUser">Max Messages/User</Label>
              <Input
                id="maxMessagesPerUser"
                type="number"
                {...register('maxMessagesPerUser', { valueAsNumber: true })}
              />
            </div>
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="trackPixelEvents">Track Pixel Events</Label>
              <p className="text-sm text-muted-foreground">
                Send recovery events to Meta Pixel for analytics
              </p>
            </div>
            <Switch
              id="trackPixelEvents"
              checked={watch('trackPixelEvents')}
              onCheckedChange={(checked) => setValue('trackPixelEvents', checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Submit */}
      <div className="flex justify-end">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Save Settings
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
