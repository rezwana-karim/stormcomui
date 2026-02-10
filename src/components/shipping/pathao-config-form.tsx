'use client';

import { useState, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import {
  IconTruck,
  IconCheck,
  IconX,
  IconLoader2,
  IconTestPipe,
  IconSettings,
  IconInfoCircle,
} from '@tabler/icons-react';
import { toast } from 'sonner';

// ============================================================================
// TYPES
// ============================================================================

interface PathaoStore {
  store_id: number;
  store_name: string;
  store_address: string;
  city_id: number;
  zone_id: number;
  is_active: number;
}

interface PathaoConfig {
  hasCredentials: boolean;
  pathaoStoreId: number | null;
  pathaoStoreName: string | null;
  pathaoMode: 'sandbox' | 'production';
  pathaoEnabled: boolean;
}

interface PathaoConfigFormProps {
  storeId: string;
  onSuccess?: () => void;
}

// ============================================================================
// VALIDATION SCHEMA
// ============================================================================

const formSchema = z.object({
  clientId: z.string().min(1, 'Client ID is required'),
  clientSecret: z.string().min(1, 'Client Secret is required'),
  username: z.string().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
  mode: z.enum(['sandbox', 'production']),
  pathaoStoreId: z.number().nullable(),
  pathaoStoreName: z.string().nullable(),
  enabled: z.boolean(),
});

type FormData = z.infer<typeof formSchema>;

// ============================================================================
// COMPONENT
// ============================================================================

export function PathaoConfigForm({ storeId, onSuccess }: PathaoConfigFormProps) {
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string; stores?: PathaoStore[] } | null>(null);
  const [availableStores, setAvailableStores] = useState<PathaoStore[]>([]);
  const [config, setConfig] = useState<PathaoConfig | null>(null);
  const [showCredentials, setShowCredentials] = useState(false);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      clientId: '',
      clientSecret: '',
      username: '',
      password: '',
      mode: 'sandbox',
      pathaoStoreId: null,
      pathaoStoreName: null,
      enabled: false,
    },
  });

  // Memoize fetchConfig to prevent infinite re-renders
  const fetchConfig = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/stores/${storeId}/pathao/configure`);
      if (res.ok) {
        const data = await res.json();
        setConfig(data.config);
        form.setValue('mode', data.config.pathaoMode);
        form.setValue('enabled', data.config.pathaoEnabled);
        form.setValue('pathaoStoreId', data.config.pathaoStoreId);
        form.setValue('pathaoStoreName', data.config.pathaoStoreName);
        
        // If credentials exist, don't show the form by default
        setShowCredentials(!data.config.hasCredentials);
      }
    } catch (error) {
      console.error('Failed to fetch Pathao config:', error);
      toast.error('Failed to load Pathao configuration');
    } finally {
      setLoading(false);
    }
  }, [storeId, form]);

  // Fetch existing configuration
  useEffect(() => {
    fetchConfig();
  }, [fetchConfig]);

  const testCredentials = async () => {
    const values = form.getValues();
    
    if (!values.clientId || !values.clientSecret || !values.username || !values.password) {
      toast.error('Please fill in all credential fields');
      return;
    }

    setTesting(true);
    setTestResult(null);

    try {
      const res = await fetch(`/api/admin/stores/${storeId}/pathao/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: values.clientId,
          clientSecret: values.clientSecret,
          username: values.username,
          password: values.password,
          mode: values.mode,
        }),
      });

      const data = await res.json();
      setTestResult({ success: data.success, message: data.message, stores: data.stores });

      if (data.success && data.stores?.length > 0) {
        setAvailableStores(data.stores);
        // Auto-select first store if none selected
        if (!form.getValues('pathaoStoreId')) {
          form.setValue('pathaoStoreId', data.stores[0].store_id);
          form.setValue('pathaoStoreName', data.stores[0].store_name);
        }
        toast.success('Connection successful!');
      } else if (data.success) {
        toast.success('Connection successful! No pickup stores found.');
      } else {
        toast.error(data.message || 'Connection failed');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Connection test failed';
      setTestResult({ success: false, message: errorMessage });
      toast.error(errorMessage);
    } finally {
      setTesting(false);
    }
  };

  const saveConfiguration = async (values: FormData) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/stores/${storeId}/pathao/configure`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: values.clientId || undefined,
          clientSecret: values.clientSecret || undefined,
          username: values.username || undefined,
          password: values.password || undefined,
          pathaoStoreId: values.pathaoStoreId,
          pathaoStoreName: values.pathaoStoreName,
          mode: values.mode,
          enabled: values.enabled,
        }),
      });

      if (res.ok) {
        toast.success('Pathao configuration saved successfully');
        setShowCredentials(false);
        fetchConfig();
        onSuccess?.();
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed to save configuration');
      }
    } catch (_error) {
      toast.error('Failed to save configuration');
    } finally {
      setSaving(false);
    }
  };

  const removeConfiguration = async () => {
    if (!confirm('Are you sure you want to remove Pathao integration? This will delete all credentials.')) {
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/admin/stores/${storeId}/pathao/configure`, {
        method: 'DELETE',
      });

      if (res.ok) {
        toast.success('Pathao configuration removed');
        form.reset();
        setConfig(null);
        setTestResult(null);
        setAvailableStores([]);
        fetchConfig();
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed to remove configuration');
      }
    } catch (_error) {
      toast.error('Failed to remove configuration');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <IconLoader2 className="h-5 w-5 animate-spin" />
            Loading Pathao Configuration...
          </CardTitle>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <IconTruck className="h-5 w-5" />
              Pathao Courier Integration
            </CardTitle>
            <CardDescription>
              Configure Pathao Courier for shipping orders in Bangladesh
            </CardDescription>
          </div>
          {config?.hasCredentials && (
            <Badge variant={config.pathaoEnabled ? 'default' : 'secondary'}>
              {config.pathaoEnabled ? 'Enabled' : 'Disabled'}
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Status Alert */}
        {config?.hasCredentials && !showCredentials && (
          <Alert>
            <IconCheck className="h-4 w-4" />
            <AlertTitle>Credentials Configured</AlertTitle>
            <AlertDescription className="flex items-center justify-between">
              <span>
                Pathao integration is configured.
                {config.pathaoStoreName && ` Pickup Store: ${config.pathaoStoreName}`}
              </span>
              <Button variant="outline" size="sm" onClick={() => setShowCredentials(true)}>
                <IconSettings className="h-4 w-4 mr-1" />
                Update Credentials
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* Info Alert */}
        <Alert variant="default">
          <IconInfoCircle className="h-4 w-4" />
          <AlertTitle>Pathao Courier API</AlertTitle>
          <AlertDescription>
            Get your API credentials from{' '}
            <a
              href="https://merchant.pathao.com/courier/developer-api"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline"
            >
              Pathao Merchant Portal
            </a>
            . Use sandbox mode for testing.
          </AlertDescription>
        </Alert>

        <form onSubmit={form.handleSubmit(saveConfiguration)} className="space-y-6">
          {/* Mode Selection */}
          <div className="space-y-2">
            <Label>Environment</Label>
            <Select
              value={form.watch('mode')}
              onValueChange={(value: 'sandbox' | 'production') => form.setValue('mode', value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select environment" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sandbox">
                  <span className="flex items-center gap-2">
                    <IconTestPipe className="h-4 w-4" />
                    Sandbox (Testing)
                  </span>
                </SelectItem>
                <SelectItem value="production">
                  <span className="flex items-center gap-2">
                    <IconTruck className="h-4 w-4" />
                    Production (Live)
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">
              {form.watch('mode') === 'sandbox'
                ? 'Test mode - no real shipments will be created'
                : 'Live mode - real shipments and charges apply'}
            </p>
          </div>

          {/* Credentials Section */}
          {(showCredentials || !config?.hasCredentials) && (
            <>
              <Separator />
              <div className="space-y-4">
                <h4 className="font-medium">API Credentials</h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="clientId">Client ID *</Label>
                    <Input
                      id="clientId"
                      placeholder="Enter Client ID"
                      {...form.register('clientId')}
                    />
                    {form.formState.errors.clientId && (
                      <p className="text-sm text-destructive">{form.formState.errors.clientId.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="clientSecret">Client Secret *</Label>
                    <Input
                      id="clientSecret"
                      type="password"
                      placeholder="Enter Client Secret"
                      {...form.register('clientSecret')}
                    />
                    {form.formState.errors.clientSecret && (
                      <p className="text-sm text-destructive">{form.formState.errors.clientSecret.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="username">Username (Email) *</Label>
                    <Input
                      id="username"
                      type="email"
                      placeholder="merchant@email.com"
                      {...form.register('username')}
                    />
                    {form.formState.errors.username && (
                      <p className="text-sm text-destructive">{form.formState.errors.username.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="password">Password *</Label>
                    <Input
                      id="password"
                      type="password"
                      placeholder="Enter password"
                      {...form.register('password')}
                    />
                    {form.formState.errors.password && (
                      <p className="text-sm text-destructive">{form.formState.errors.password.message}</p>
                    )}
                  </div>
                </div>

                {/* Test Button */}
                <Button type="button" variant="outline" onClick={testCredentials} disabled={testing}>
                  {testing ? (
                    <>
                      <IconLoader2 className="h-4 w-4 mr-2 animate-spin" />
                      Testing Connection...
                    </>
                  ) : (
                    <>
                      <IconTestPipe className="h-4 w-4 mr-2" />
                      Test Connection
                    </>
                  )}
                </Button>

                {/* Test Result */}
                {testResult && (
                  <Alert variant={testResult.success ? 'default' : 'destructive'}>
                    {testResult.success ? <IconCheck className="h-4 w-4" /> : <IconX className="h-4 w-4" />}
                    <AlertTitle>{testResult.success ? 'Success' : 'Failed'}</AlertTitle>
                    <AlertDescription>{testResult.message}</AlertDescription>
                  </Alert>
                )}
              </div>
            </>
          )}

          {/* Store Selection */}
          {(availableStores.length > 0 || config?.pathaoStoreId) && (
            <>
              <Separator />
              <div className="space-y-4">
                <h4 className="font-medium">Pickup Store</h4>
                <div className="space-y-2">
                  <Label>Select Pickup Store</Label>
                  <Select
                    value={form.watch('pathaoStoreId')?.toString() || ''}
                    onValueChange={(value) => {
                      const store = availableStores.find(s => s.store_id.toString() === value);
                      form.setValue('pathaoStoreId', store?.store_id || null);
                      form.setValue('pathaoStoreName', store?.store_name || null);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select pickup location" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableStores.map((store) => (
                        <SelectItem key={store.store_id} value={store.store_id.toString()}>
                          <span className="flex flex-col">
                            <span className="font-medium">{store.store_name}</span>
                            <span className="text-sm text-muted-foreground">{store.store_address}</span>
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-sm text-muted-foreground">
                    This is the location where Pathao will pick up orders.
                  </p>
                </div>
              </div>
            </>
          )}

          {/* Enable/Disable Toggle */}
          <Separator />
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="enabled">Enable Pathao Integration</Label>
              <p className="text-sm text-muted-foreground">
                When enabled, you can use Pathao to ship orders
              </p>
            </div>
            <Switch
              id="enabled"
              checked={form.watch('enabled')}
              onCheckedChange={(checked) => form.setValue('enabled', checked)}
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between pt-4">
            <div>
              {config?.hasCredentials && (
                <Button
                  type="button"
                  variant="destructive"
                  onClick={removeConfiguration}
                  disabled={saving}
                >
                  <IconX className="h-4 w-4 mr-2" />
                  Remove Integration
                </Button>
              )}
            </div>
            <Button type="submit" disabled={saving}>
              {saving ? (
                <>
                  <IconLoader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <IconCheck className="h-4 w-4 mr-2" />
                  Save Configuration
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
