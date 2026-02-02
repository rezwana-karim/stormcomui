'use client';

/**
 * Recovery Settings Component
 * 
 * Form for configuring recovery settings.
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
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Loader2, Save, AlertTriangle, Info } from 'lucide-react';
import type { VendorRecoveryConfig } from '@prisma/client';

// ============================================================================
// Types & Validation
// ============================================================================

const settingsSchema = z.object({
  recoveryEnabled: z.boolean(),
  abandonmentThresholdMinutes: z.number().min(10).max(1440),
  maxRecoveryAttempts: z.number().min(1).max(5),
  firstAttemptDelayMinutes: z.number().min(5).max(1440),
  secondAttemptDelayMinutes: z.number().min(60).max(4320),
  thirdAttemptDelayMinutes: z.number().min(1440).max(10080),
  messengerEnabled: z.boolean(),
  emailEnabled: z.boolean(),
  smsEnabled: z.boolean(),
  discountEnabled: z.boolean(),
  discountType: z.enum(['PERCENTAGE', 'FIXED']),
  discountValue: z.number().min(0).max(100).nullable(),
  discountMinCartValue: z.number().min(0).nullable(),
  messageTemplate: z.string().max(1000),
  subjectTemplate: z.string().max(200),
});

type SettingsFormData = z.infer<typeof settingsSchema>;

interface RecoverySettingsProps {
  storeId: string;
  config: VendorRecoveryConfig | null;
  hasMessenger: boolean;
  onConfigUpdate: (config: VendorRecoveryConfig) => void;
}

// ============================================================================
// Default Values
// ============================================================================

const defaultValues: SettingsFormData = {
  recoveryEnabled: false,
  abandonmentThresholdMinutes: 60,
  maxRecoveryAttempts: 3,
  firstAttemptDelayMinutes: 30,
  secondAttemptDelayMinutes: 1440,
  thirdAttemptDelayMinutes: 4320,
  messengerEnabled: true,
  emailEnabled: false,
  smsEnabled: false,
  discountEnabled: false,
  discountType: 'PERCENTAGE',
  discountValue: null,
  discountMinCartValue: null,
  messageTemplate: 'Hi {{customer_name}}! You left some items in your cart. Complete your order now!',
  subjectTemplate: "Don't forget your cart at {{store_name}}!",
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
          recoveryEnabled: config.recoveryEnabled,
          abandonmentThresholdMinutes: config.abandonmentThresholdMinutes,
          maxRecoveryAttempts: config.maxRecoveryAttempts,
          firstAttemptDelayMinutes: config.firstAttemptDelayMinutes,
          secondAttemptDelayMinutes: config.secondAttemptDelayMinutes,
          thirdAttemptDelayMinutes: config.thirdAttemptDelayMinutes,
          messengerEnabled: config.messengerEnabled,
          emailEnabled: config.emailEnabled,
          smsEnabled: config.smsEnabled,
          discountEnabled: config.discountEnabled,
          discountType: config.discountType as 'PERCENTAGE' | 'FIXED',
          discountValue: config.discountValue?.toNumber() ?? null,
          discountMinCartValue: config.discountMinCartValue?.toNumber() ?? null,
          messageTemplate: config.messageTemplate,
          subjectTemplate: config.subjectTemplate,
        }
      : defaultValues,
  });

  const { register, handleSubmit, watch, setValue, formState: { errors } } = form;
  const watchDiscountEnabled = watch('discountEnabled');
  const watchMessengerEnabled = watch('messengerEnabled');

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
      toast.success('Settings saved successfully');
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
              <Label htmlFor="recoveryEnabled">Enable Cart Recovery</Label>
              <p className="text-sm text-muted-foreground">
                Automatically send recovery messages for abandoned carts
              </p>
            </div>
            <Switch
              id="recoveryEnabled"
              checked={watch('recoveryEnabled')}
              onCheckedChange={(checked) => setValue('recoveryEnabled', checked)}
            />
          </div>

          <Separator />

          {/* Abandonment Threshold */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="abandonmentThresholdMinutes">
                Abandonment Threshold (minutes)
              </Label>
              <Input
                id="abandonmentThresholdMinutes"
                type="number"
                {...register('abandonmentThresholdMinutes', { valueAsNumber: true })}
              />
              <p className="text-xs text-muted-foreground">
                Time after last activity before cart is considered abandoned (10-1440)
              </p>
              {errors.abandonmentThresholdMinutes && (
                <p className="text-xs text-destructive">
                  {errors.abandonmentThresholdMinutes.message}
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

          {/* Timing */}
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="firstAttemptDelayMinutes">1st Message Delay</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="firstAttemptDelayMinutes"
                  type="number"
                  {...register('firstAttemptDelayMinutes', { valueAsNumber: true })}
                />
                <span className="text-sm text-muted-foreground">min</span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="secondAttemptDelayMinutes">2nd Message Delay</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="secondAttemptDelayMinutes"
                  type="number"
                  {...register('secondAttemptDelayMinutes', { valueAsNumber: true })}
                />
                <span className="text-sm text-muted-foreground">min</span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="thirdAttemptDelayMinutes">3rd Message Delay</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="thirdAttemptDelayMinutes"
                  type="number"
                  {...register('thirdAttemptDelayMinutes', { valueAsNumber: true })}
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
              checked={watch('messengerEnabled')}
              onCheckedChange={(checked) => setValue('messengerEnabled', checked)}
              disabled={!hasMessenger}
            />
          </div>

          {/* Email - Coming Soon */}
          <div className="flex items-center justify-between rounded-lg border p-4 opacity-60">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <Label>Email</Label>
                <span className="rounded bg-muted px-2 py-0.5 text-xs">Coming Soon</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Send recovery emails to customers
              </p>
            </div>
            <Switch
              checked={false}
              disabled
            />
          </div>

          {/* SMS - Coming Soon */}
          <div className="flex items-center justify-between rounded-lg border p-4 opacity-60">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <Label>SMS</Label>
                <span className="rounded bg-muted px-2 py-0.5 text-xs">Coming Soon</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Send recovery SMS to customers
              </p>
            </div>
            <Switch
              checked={false}
              disabled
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
              <Label htmlFor="discountEnabled">Enable Recovery Discount</Label>
              <p className="text-sm text-muted-foreground">
                Offer a discount in recovery messages
              </p>
            </div>
            <Switch
              id="discountEnabled"
              checked={watch('discountEnabled')}
              onCheckedChange={(checked) => setValue('discountEnabled', checked)}
            />
          </div>

          {watchDiscountEnabled && (
            <>
              <Separator />
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="discountType">Discount Type</Label>
                  <Select
                    value={watch('discountType')}
                    onValueChange={(v) => setValue('discountType', v as 'PERCENTAGE' | 'FIXED')}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PERCENTAGE">Percentage (%)</SelectItem>
                      <SelectItem value="FIXED">Fixed Amount ($)</SelectItem>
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
                  <Label htmlFor="discountMinCartValue">Minimum Cart Value</Label>
                  <Input
                    id="discountMinCartValue"
                    type="number"
                    step="0.01"
                    placeholder="No minimum"
                    {...register('discountMinCartValue', { valueAsNumber: true })}
                  />
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Message Templates */}
      <Card>
        <CardHeader>
          <CardTitle>Message Templates</CardTitle>
          <CardDescription>
            Customize the recovery message content
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              Available variables: {'{{customer_name}}'}, {'{{store_name}}'}, {'{{cart_total}}'}, {'{{recovery_link}}'}, {'{{discount_code}}'}
            </AlertDescription>
          </Alert>

          <div className="space-y-2">
            <Label htmlFor="subjectTemplate">Subject / Notification Title</Label>
            <Input
              id="subjectTemplate"
              {...register('subjectTemplate')}
              placeholder="Don't forget your cart at {{store_name}}!"
            />
            {errors.subjectTemplate && (
              <p className="text-xs text-destructive">{errors.subjectTemplate.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="messageTemplate">Message Body</Label>
            <Textarea
              id="messageTemplate"
              rows={4}
              {...register('messageTemplate')}
              placeholder="Hi {{customer_name}}! You left some items in your cart..."
            />
            {errors.messageTemplate && (
              <p className="text-xs text-destructive">{errors.messageTemplate.message}</p>
            )}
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
