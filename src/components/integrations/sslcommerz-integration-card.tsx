/**
 * SSLCommerz Integration Card
 * Dashboard component for store owners to manage SSLCommerz payment gateway
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  CreditCard,
  Check,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  TestTube,
  Power,
  Trash2,
  ShieldCheck,
  ExternalLink,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert';
import { toast } from 'sonner';

interface SSLCommerzStatus {
  configured: boolean;
  id?: string;
  isActive: boolean;
  isTestMode: boolean;
  hasCredentials: boolean;
  maskedStoreId?: string;
  storeName?: string;
  createdAt?: string;
  updatedAt?: string;
}

export function SSLCommerzIntegrationCard() {
  const [status, setStatus] = useState<SSLCommerzStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfigForm, setShowConfigForm] = useState(false);
  const [showRemoveDialog, setShowRemoveDialog] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    storeId: '',
    storePassword: '',
    isTestMode: true,
    isActive: false,
  });

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/integrations/sslcommerz');
      if (res.ok) {
        const data = await res.json();
        setStatus(data);
        if (data.configured) {
          setFormData((prev) => ({
            ...prev,
            isTestMode: data.isTestMode,
            isActive: data.isActive,
          }));
        }
      } else if (res.status === 404) {
        const errorData = await res.json();
        console.error('[SSLCommerz] Store not found:', errorData.error);
        // Set a notfound state
        setStatus({
          configured: false,
          isActive: false,
          isTestMode: true,
          hasCredentials: false,
        });
      } else {
        console.error('[SSLCommerz] Failed to fetch status:', res.status);
        setStatus({
          configured: false,
          isActive: false,
          isTestMode: true,
          hasCredentials: false,
        });
      }
    } catch (error) {
      console.error('[SSLCommerz] Error fetching status:', error);
      setStatus({
        configured: false,
        isActive: false,
        isTestMode: true,
        hasCredentials: false,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setTestResult(null);

    try {
      const res = await fetch('/api/integrations/sslcommerz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to save');
      }

      toast.success('SSLCommerz credentials saved', {
        description: data.isActive
          ? 'SSLCommerz is now active on your storefront checkout.'
          : 'Enable the integration to show it in your checkout.',
      });

      setShowConfigForm(false);
      setFormData((prev) => ({ ...prev, storeId: '', storePassword: '' }));
      fetchStatus();
    } catch (error) {
      toast.error('Failed to save credentials', {
        description: error instanceof Error ? error.message : 'Please try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTestCredentials = async () => {
    if (!formData.storeId || !formData.storePassword) {
      toast.error('Enter your credentials first');
      return;
    }

    setTesting(true);
    setTestResult(null);

    try {
      const res = await fetch('/api/integrations/sslcommerz/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          storeId: formData.storeId,
          storePassword: formData.storePassword,
          isTestMode: formData.isTestMode,
        }),
      });

      const data = await res.json();
      setTestResult({
        success: data.success,
        message: data.message || data.error,
      });

      if (data.success) {
        toast.success('Credentials are valid!');
      } else {
        toast.error('Credential validation failed');
      }
    } catch {
      setTestResult({
        success: false,
        message: 'Network error. Could not connect.',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleToggleActive = async () => {
    if (!status?.configured) return;

    const newActive = !status.isActive;

    try {
      const res = await fetch('/api/payments/configurations/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gateway: 'SSLCOMMERZ',
          isActive: newActive,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to toggle');
      }

      toast.success(
        newActive
          ? 'SSLCommerz enabled – it will now appear in your storefront checkout.'
          : 'SSLCommerz disabled – removed from storefront checkout.'
      );

      fetchStatus();
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Failed to toggle SSLCommerz status';
      toast.error(errorMsg);
    }
  };

  const handleRemove = async () => {
    setRemoving(true);

    try {
      const res = await fetch('/api/integrations/sslcommerz', {
        method: 'DELETE',
      });

      if (!res.ok) throw new Error('Failed to remove');

      toast.success('SSLCommerz integration removed');
      setShowRemoveDialog(false);
      fetchStatus();
    } catch {
      toast.error('Failed to remove integration');
    } finally {
      setRemoving(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  const isConnected = status?.configured && status.hasCredentials;

  return (
    <>
      <Card className={isConnected && status?.isActive ? 'border-green-200 dark:border-green-900' : ''}>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-red-500 to-orange-500 text-white" aria-hidden="true">
                <CreditCard className="h-6 w-6" />
              </div>
              <div>
                <CardTitle className="text-lg">SSLCommerz</CardTitle>
                <CardDescription>
                  Bangladesh payment gateway – Cards, bKash, Nagad & more
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isConnected ? (
                <Badge
                  variant={status?.isActive ? 'default' : 'secondary'}
                  className={status?.isActive ? 'bg-green-600' : ''}
                >
                  {status?.isActive ? (
                    <>
                      <Check className="h-3 w-3 mr-1" aria-hidden="true" />
                      Active
                    </>
                  ) : (
                    'Disabled'
                  )}
                </Badge>
              ) : (
                <Badge variant="outline">Not Connected</Badge>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {isConnected && (
            <>
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div className="space-y-0.5">
                  <p className="text-sm font-medium">Show in Checkout</p>
                  <p className="text-xs text-muted-foreground">
                    {status?.isActive
                      ? 'Customers can pay with SSLCommerz at checkout'
                      : 'SSLCommerz is hidden from storefront checkout'}
                  </p>
                </div>
                <Switch
                  checked={status?.isActive ?? false}
                  onCheckedChange={handleToggleActive}
                  aria-label="Toggle SSLCommerz in checkout"
                />
              </div>

              <div className="rounded-lg border p-3 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Store ID</span>
                  <span className="font-mono">{status?.maskedStoreId || '****'}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Mode</span>
                  <Badge variant={status?.isTestMode ? 'secondary' : 'default'}>
                    {status?.isTestMode ? 'Sandbox' : 'Production'}
                  </Badge>
                </div>
                {status?.updatedAt && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Last Updated</span>
                    <span>{new Date(status.updatedAt).toLocaleDateString()}</span>
                  </div>
                )}
              </div>
            </>
          )}

          {!isConnected && (
            <Alert>
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <AlertTitle>Secure Payment Gateway</AlertTitle>
              <AlertDescription>
                Connect your SSLCommerz merchant account to accept online payments.
                Customers will see the payment option at checkout once enabled.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>

        <CardFooter className="flex gap-2 flex-wrap">
          {isConnected ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowConfigForm(true)}
              >
                Update Credentials
              </Button>
              <Dialog open={showRemoveDialog} onOpenChange={setShowRemoveDialog}>
                <DialogTrigger asChild>
                  <Button variant="destructive" size="sm">
                    <Trash2 className="h-4 w-4 mr-1" aria-hidden="true" />
                    Remove
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Remove SSLCommerz Integration</DialogTitle>
                    <DialogDescription>
                      This will remove your SSLCommerz credentials and disable the
                      payment option from your storefront checkout. This action cannot
                      be undone.
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <Button
                      variant="outline"
                      onClick={() => setShowRemoveDialog(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={handleRemove}
                      disabled={removing}
                    >
                      {removing ? (
                        <Loader2 className="h-4 w-4 mr-1 animate-spin" aria-hidden="true" />
                      ) : (
                        <Trash2 className="h-4 w-4 mr-1" aria-hidden="true" />
                      )}
                      Remove Integration
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </>
          ) : (
            <Button onClick={() => setShowConfigForm(true)} className="w-full">
              <Power className="h-4 w-4 mr-2" aria-hidden="true" />
              Connect SSLCommerz
            </Button>
          )}
        </CardFooter>
      </Card>

      {/* Configuration Form Dialog */}
      <Dialog open={showConfigForm} onOpenChange={setShowConfigForm}>
        <DialogContent className="sm:max-w-[520px]">
          <form onSubmit={handleSave}>
            <DialogHeader>
              <DialogTitle>
                {isConnected ? 'Update SSLCommerz Credentials' : 'Connect SSLCommerz'}
              </DialogTitle>
              <DialogDescription>
                Enter your SSLCommerz merchant credentials. You can find these in your{' '}
                <a
                  href="https://merchant.sslcommerz.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline inline-flex items-center gap-1"
                >
                  SSLCommerz Merchant Panel
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="ssl-store-id">Store ID *</Label>
                <Input
                  id="ssl-store-id"
                  placeholder="e.g., yourstoreid123"
                  value={formData.storeId}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, storeId: e.target.value }))
                  }
                  required
                  autoComplete="off"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="ssl-store-password">Store Password *</Label>
                <div className="relative">
                  <Input
                    id="ssl-store-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="e.g., yourstoreid123@ssl"
                    value={formData.storePassword}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        storePassword: e.target.value,
                      }))
                    }
                    required
                    autoComplete="new-password"
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </Button>
                </div>
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="ssl-test-mode">Sandbox Mode</Label>
                  <p className="text-xs text-muted-foreground">
                    Use SSLCommerz sandbox for testing
                  </p>
                </div>
                <Switch
                  id="ssl-test-mode"
                  checked={formData.isTestMode}
                  onCheckedChange={(checked) =>
                    setFormData((prev) => ({ ...prev, isTestMode: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="ssl-active">Enable at Checkout</Label>
                  <p className="text-xs text-muted-foreground">
                    Show SSLCommerz in storefront checkout
                  </p>
                </div>
                <Switch
                  id="ssl-active"
                  checked={formData.isActive}
                  onCheckedChange={(checked) =>
                    setFormData((prev) => ({ ...prev, isActive: checked }))
                  }
                />
              </div>

              {/* Test Result */}
              {testResult && (
                <Alert variant={testResult.success ? 'default' : 'destructive'}>
                  {testResult.success ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="h-4 w-4" aria-hidden="true" />
                  )}
                  <AlertDescription>{testResult.message}</AlertDescription>
                </Alert>
              )}
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleTestCredentials}
                disabled={testing || !formData.storeId || !formData.storePassword}
              >
                {testing ? (
                  <Loader2 className="h-4 w-4 mr-1 animate-spin" aria-hidden="true" />
                ) : (
                  <TestTube className="h-4 w-4 mr-1" aria-hidden="true" />
                )}
                Test Credentials
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <Loader2 className="h-4 w-4 mr-1 animate-spin" aria-hidden="true" />
                ) : (
                  <Check className="h-4 w-4 mr-1" aria-hidden="true" />
                )}
                {isConnected ? 'Update' : 'Connect & Save'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
