'use client';

// src/app/dashboard/stores/[storeId]/shipping/pathao-settings-form.tsx
// Client-side form for Pathao Courier configuration with password grant OAuth2

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Loader2, CheckCircle2, XCircle, ExternalLink, Eye, EyeOff, Settings, Truck, Package } from 'lucide-react';
import { toast } from 'sonner';

interface PathaoStore {
  store_id: number;
  store_name: string;
  store_address: string;
  city_id: number;
  zone_id: number;
  is_active: number;
}

interface PathaoSettings {
  clientId: string;
  clientSecret: string;
  username: string;
  password: string;
  refreshToken: string;
  storeId: string;
  storeName: string;
  mode: string;
  enabled: boolean;
}

interface PathaoSettingsFormProps {
  storeId: string;
  storeName: string;
  initialSettings: Partial<PathaoSettings>;
}

export function PathaoSettingsForm({ storeId, storeName, initialSettings }: PathaoSettingsFormProps) {
  const router = useRouter();
  const [settings, setSettings] = useState<PathaoSettings>({
    clientId: initialSettings.clientId || '',
    clientSecret: initialSettings.clientSecret || '',
    username: initialSettings.username || '',
    password: initialSettings.password || '',
    refreshToken: initialSettings.refreshToken || '',
    storeId: initialSettings.storeId || '',
    storeName: initialSettings.storeName || '',
    mode: initialSettings.mode || 'sandbox',
    enabled: initialSettings.enabled || false,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string; stores?: PathaoStore[] } | null>(null);
  const [availableStores, setAvailableStores] = useState<PathaoStore[]>([]);
  const [showSecrets, setShowSecrets] = useState({
    clientSecret: false,
    password: false,
  });

  const isConfigured = settings.clientId && settings.clientSecret && settings.username && settings.password;

  const handleSave = async () => {
    setIsSaving(true);
    setTestResult(null);

    try {
      const response = await fetch(`/api/admin/stores/${storeId}/pathao/configure`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: settings.clientId,
          clientSecret: settings.clientSecret,
          username: settings.username,
          password: settings.password,
          pathaoStoreId: settings.storeId ? parseInt(settings.storeId) : null,
          pathaoStoreName: settings.storeName || null,
          mode: settings.mode,
          enabled: settings.enabled,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to save settings');
      }

      toast.success('Pathao settings saved successfully');
      router.refresh();
    } catch (error) {
      console.error('Save error:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestConnection = async () => {
    if (!isConfigured) {
      toast.error('Please fill in all required fields (Client ID, Secret, Username, Password)');
      return;
    }

    setIsTesting(true);
    setTestResult(null);

    try {
      const testUrl = `/api/admin/stores/${storeId}/pathao/test`;
      console.log('[Pathao Test] Calling:', testUrl);
      console.log('[Pathao Test] Payload:', {
        clientId: settings.clientId?.substring(0, 5) + '...',
        username: settings.username,
        mode: settings.mode,
      });

      // Test credentials using the test endpoint
      const testResponse = await fetch(testUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: settings.clientId,
          clientSecret: settings.clientSecret,
          username: settings.username,
          password: settings.password,
          mode: settings.mode,
        }),
      });

      console.log('[Pathao Test] Response status:', testResponse.status);
      console.log('[Pathao Test] Response headers:', Object.fromEntries(testResponse.headers.entries()));

      const contentType = testResponse.headers.get('content-type');
      let testData;
      
      if (contentType?.includes('application/json')) {
        testData = await testResponse.json();
      } else {
        const text = await testResponse.text();
        console.error('[Pathao Test] Non-JSON response:', text);
        throw new Error('Received HTML instead of JSON. The API endpoint may not exist.');
      }

      console.log('[Pathao Test] Response data:', testData);
      
      if (testData.success) {
        setTestResult({
          success: true,
          message: testData.message || 'Connection successful!',
          stores: testData.stores,
        });
        
        // Update available stores if any
        if (testData.stores?.length > 0) {
          setAvailableStores(testData.stores);
          // Auto-select first store if none selected
          if (!settings.storeId) {
            setSettings(prev => ({
              ...prev,
              storeId: String(testData.stores[0].store_id),
              storeName: testData.stores[0].store_name,
            }));
          }
        }
        
        toast.success('Pathao connection test successful');
      } else {
        throw new Error(testData.message || testData.error || 'Authentication test failed');
      }
    } catch (error) {
      console.error('Test error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Connection test failed';
      setTestResult({
        success: false,
        message: errorMessage,
      });
      toast.error(errorMessage);
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Status Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Pathao Integration Status</CardTitle>
              <CardDescription>
                Current configuration status for {storeName}
              </CardDescription>
            </div>
            {isConfigured ? (
              <Badge variant="default" className="gap-1">
                <CheckCircle2 className="h-3 w-3" />
                Configured
              </Badge>
            ) : (
              <Badge variant="secondary" className="gap-1">
                <XCircle className="h-3 w-3" />
                Not Configured
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Mode:</span>
              <Badge variant={settings.mode === 'production' ? 'default' : 'outline'}>
                {settings.mode === 'production' ? 'Production' : 'Sandbox'}
              </Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Client ID:</span>
              <span className="font-mono text-xs">
                {settings.clientId ? '••••••••' + settings.clientId.slice(-4) : 'Not set'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Store ID:</span>
              <span>{settings.storeId || 'Not set'}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Configuration Form */}
      <Card>
        <CardHeader>
          <CardTitle>Pathao API Configuration</CardTitle>
          <CardDescription>
            Enter your Pathao Courier API credentials. You can obtain these from your{' '}
            <a
              href="https://merchant.pathao.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline inline-flex items-center gap-1"
            >
              Pathao Merchant Dashboard
              <ExternalLink className="h-3 w-3" />
            </a>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Mode Selection */}
          <div className="space-y-2">
            <Label htmlFor="mode">Environment Mode</Label>
            <Select
              value={settings.mode}
              onValueChange={(value) => setSettings({ ...settings, mode: value })}
            >
              <SelectTrigger id="mode">
                <SelectValue placeholder="Select mode" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sandbox">Sandbox (Testing)</SelectItem>
                <SelectItem value="production">Production (Live)</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Use sandbox mode for testing without creating real shipments
            </p>
          </div>

          {/* Client ID */}
          <div className="space-y-2">
            <Label htmlFor="clientId">Client ID *</Label>
            <Input
              id="clientId"
              type="text"
              placeholder="your_client_id"
              value={settings.clientId}
              onChange={(e) => setSettings({ ...settings, clientId: e.target.value })}
            />
          </div>

          {/* Client Secret */}
          <div className="space-y-2">
            <Label htmlFor="clientSecret">Client Secret *</Label>
            <div className="relative">
              <Input
                id="clientSecret"
                type={showSecrets.clientSecret ? 'text' : 'password'}
                placeholder="your_client_secret"
                value={settings.clientSecret}
                onChange={(e) => setSettings({ ...settings, clientSecret: e.target.value })}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() =>
                  setShowSecrets({ ...showSecrets, clientSecret: !showSecrets.clientSecret })
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showSecrets.clientSecret ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <Separator />

          {/* Merchant Username */}
          <div className="space-y-2">
            <Label htmlFor="username">Merchant Email/Username *</Label>
            <Input
              id="username"
              type="email"
              placeholder="merchant@example.com"
              value={settings.username}
              onChange={(e) => setSettings({ ...settings, username: e.target.value })}
            />
            <p className="text-xs text-muted-foreground">
              Your Pathao merchant account email address
            </p>
          </div>

          {/* Merchant Password */}
          <div className="space-y-2">
            <Label htmlFor="password">Merchant Password *</Label>
            <div className="relative">
              <Input
                id="password"
                type={showSecrets.password ? 'text' : 'password'}
                placeholder="••••••••"
                value={settings.password}
                onChange={(e) => setSettings({ ...settings, password: e.target.value })}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() =>
                  setShowSecrets({ ...showSecrets, password: !showSecrets.password })
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showSecrets.password ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              Your Pathao merchant account password
            </p>
          </div>

          <Separator />
          
          {/* Store ID (Pickup Location) */}
          <div className="space-y-2">
            <Label htmlFor="storeId">Pathao Store (Pickup Location) *</Label>
            {availableStores.length > 0 ? (
              <Select
                value={settings.storeId}
                onValueChange={(value) => {
                  const store = availableStores.find(s => String(s.store_id) === value);
                  setSettings({ 
                    ...settings, 
                    storeId: value,
                    storeName: store?.store_name || ''
                  });
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select pickup store" />
                </SelectTrigger>
                <SelectContent>
                  {availableStores.map((store) => (
                    <SelectItem key={store.store_id} value={String(store.store_id)}>
                      {store.store_name} ({store.store_address})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                id="storeId"
                type="number"
                placeholder="123"
                value={settings.storeId}
                onChange={(e) => setSettings({ ...settings, storeId: e.target.value })}
              />
            )}
            <p className="text-xs text-muted-foreground">
              {availableStores.length > 0 
                ? 'Select your pickup location from the list'
                : 'Test connection to load available stores, or enter Store ID manually'}
            </p>
          </div>

          {/* Enable/Disable Integration */}
          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
              <Label htmlFor="enabled">Enable Pathao Integration</Label>
              <p className="text-sm text-muted-foreground">
                Turn on to use Pathao for shipping orders
              </p>
            </div>
            <Switch
              id="enabled"
              checked={settings.enabled}
              onCheckedChange={(checked) => setSettings({ ...settings, enabled: checked })}
            />
          </div>

          {/* Test Result */}
          {testResult && (
            <Alert variant={testResult.success ? 'default' : 'destructive'}>
              {testResult.success ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <XCircle className="h-4 w-4" />
              )}
              <AlertTitle>{testResult.success ? 'Success' : 'Error'}</AlertTitle>
              <AlertDescription>
                {testResult.message}
                {testResult.stores && testResult.stores.length > 0 && (
                  <span className="block mt-1 text-xs">
                    Found {testResult.stores.length} pickup store(s)
                  </span>
                )}
              </AlertDescription>
            </Alert>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            <Button
              onClick={handleTestConnection}
              variant="outline"
              disabled={isSaving || isTesting || !isConfigured}
            >
              {isTesting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Test Connection
            </Button>
            
            <Button
              onClick={handleSave}
              disabled={isSaving || isTesting || !isConfigured}
            >
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Settings
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Quick Links */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Truck className="h-5 w-5" />
            Shipment Management
          </CardTitle>
          <CardDescription>
            Access shipment features after configuration
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3">
            <Link href={`/dashboard/stores/${storeId}/shipping/shipments`}>
              <Button variant="outline" disabled={!settings.enabled}>
                <Package className="h-4 w-4 mr-2" />
                View Shipments
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Help Card */}
      <Card>
        <CardHeader>
          <CardTitle>Setup Instructions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>
            <strong>Getting Your API Credentials:</strong>
          </p>
          <ol className="list-decimal list-inside space-y-1 ml-2">
            <li>Sign up at <a href="https://pathao.com/courier" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">pathao.com/courier</a></li>
            <li>Log in to your <a href="https://merchant.pathao.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">merchant dashboard</a></li>
            <li>Navigate to Developer API section</li>
            <li>Copy your <strong>Client ID</strong> and <strong>Client Secret</strong></li>
            <li>Use your merchant login credentials (email and password)</li>
          </ol>
          <Alert className="mt-4">
            <Settings className="h-4 w-4" />
            <AlertTitle>Pre-configured Credentials</AlertTitle>
            <AlertDescription>
              <p className="mb-2">You can use these pre-configured API credentials:</p>
              <ul className="text-xs font-mono space-y-1">
                <li><strong>Client ID:</strong> y5eVQGOdEP</li>
                <li><strong>Client Secret:</strong> LzfKVBGJvCo0pwtAMk7N4zi68flleqzqSnQLyNo1</li>
              </ul>
              <p className="mt-2 text-xs">Enter your Pathao merchant username/password to authenticate.</p>
            </AlertDescription>
          </Alert>
          <p className="pt-2">
            <strong>Testing:</strong> Always test with sandbox mode first before switching to production.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
