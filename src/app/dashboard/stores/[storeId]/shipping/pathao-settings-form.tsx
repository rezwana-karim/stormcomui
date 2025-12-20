'use client';

// src/app/dashboard/stores/[storeId]/shipping/pathao-settings-form.tsx
// Client-side form for Pathao Courier configuration

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Loader2, CheckCircle2, XCircle, ExternalLink, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';

interface PathaoSettings {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  storeId: string;
  mode: string;
}

interface PathaoSettingsFormProps {
  storeId: string;
  storeName: string;
  initialSettings: PathaoSettings;
}

export function PathaoSettingsForm({ storeId, storeName, initialSettings }: PathaoSettingsFormProps) {
  const router = useRouter();
  const [settings, setSettings] = useState<PathaoSettings>(initialSettings);
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [showSecrets, setShowSecrets] = useState({
    clientSecret: false,
    refreshToken: false,
  });

  const isConfigured = settings.clientId && settings.clientSecret && settings.refreshToken && settings.storeId;

  const handleSave = async () => {
    setIsSaving(true);
    setTestResult(null);

    try {
      const response = await fetch(`/api/stores/${storeId}/pathao/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pathaoClientId: settings.clientId,
          pathaoClientSecret: settings.clientSecret,
          pathaoRefreshToken: settings.refreshToken,
          pathaoStoreId: settings.storeId ? parseInt(settings.storeId) : null,
          pathaoMode: settings.mode,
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
      toast.error('Please fill in all required fields');
      return;
    }

    setIsTesting(true);
    setTestResult(null);

    try {
      // First save the settings
      const saveResponse = await fetch(`/api/stores/${storeId}/pathao/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pathaoClientId: settings.clientId,
          pathaoClientSecret: settings.clientSecret,
          pathaoRefreshToken: settings.refreshToken,
          pathaoStoreId: settings.storeId ? parseInt(settings.storeId) : null,
          pathaoMode: settings.mode,
        }),
      });

      if (!saveResponse.ok) {
        throw new Error('Failed to save settings before testing');
      }

      // Get the organization ID
      const storeResponse = await fetch(`/api/stores/${storeId}`);
      const storeData = await storeResponse.json();
      const organizationId = storeData.store?.organizationId;

      if (!organizationId) {
        throw new Error('Could not retrieve organization ID');
      }

      // Test authentication
      const testResponse = await fetch(
        `/api/shipping/pathao/auth?organizationId=${organizationId}`
      );

      if (!testResponse.ok) {
        const error = await testResponse.json();
        throw new Error(error.error || 'Authentication test failed');
      }

      const testData = await testResponse.json();
      setTestResult({
        success: true,
        message: `Connection successful! Token generated (${testData.tokenLength} chars)`,
      });
      toast.success('Pathao connection test successful');
      router.refresh();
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

          {/* Refresh Token */}
          <div className="space-y-2">
            <Label htmlFor="refreshToken">Refresh Token *</Label>
            <div className="relative">
              <Input
                id="refreshToken"
                type={showSecrets.refreshToken ? 'text' : 'password'}
                placeholder="your_refresh_token"
                value={settings.refreshToken}
                onChange={(e) => setSettings({ ...settings, refreshToken: e.target.value })}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() =>
                  setShowSecrets({ ...showSecrets, refreshToken: !showSecrets.refreshToken })
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showSecrets.refreshToken ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {/* Store ID (Pickup Location) */}
          <div className="space-y-2">
            <Label htmlFor="storeId">Pathao Store ID (Pickup Location) *</Label>
            <Input
              id="storeId"
              type="number"
              placeholder="123"
              value={settings.storeId}
              onChange={(e) => setSettings({ ...settings, storeId: e.target.value })}
            />
            <p className="text-xs text-muted-foreground">
              Your pickup location ID from Pathao (where parcels will be collected from)
            </p>
          </div>

          {/* Test Result */}
          {testResult && (
            <Alert variant={testResult.success ? 'default' : 'destructive'}>
              <AlertDescription className="flex items-center gap-2">
                {testResult.success ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )}
                {testResult.message}
              </AlertDescription>
            </Alert>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            <Button
              onClick={handleSave}
              disabled={isSaving || isTesting || !isConfigured}
            >
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Settings
            </Button>

            <Button
              variant="outline"
              onClick={handleTestConnection}
              disabled={isSaving || isTesting || !isConfigured}
            >
              {isTesting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Test Connection
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Help Card */}
      <Card>
        <CardHeader>
          <CardTitle>Need Help?</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>
            <strong>Getting Your API Credentials:</strong>
          </p>
          <ol className="list-decimal list-inside space-y-1 ml-2">
            <li>Sign up at <a href="https://pathao.com/courier" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">pathao.com/courier</a></li>
            <li>Log in to your <a href="https://merchant.pathao.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">merchant dashboard</a></li>
            <li>Navigate to API Settings or Developer section</li>
            <li>Generate or copy your Client ID, Client Secret, and Refresh Token</li>
            <li>Note your Store ID (pickup location)</li>
          </ol>
          <p className="pt-2">
            <strong>Testing:</strong> Always test with sandbox mode first before switching to production.
          </p>
          <p>
            For more information, visit the{' '}
            <a
              href="https://pathao.com/courier-api-docs"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              Pathao API Documentation
            </a>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
