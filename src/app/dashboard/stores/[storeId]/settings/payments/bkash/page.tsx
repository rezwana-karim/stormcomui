// src/app/dashboard/stores/[storeId]/settings/payments/bkash/page.tsx
// bKash Payment Settings Page - Store owners can configure their bKash integration
"use client";

import { useState, useEffect, use, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Loader2, 
  Save, 
  TestTube, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  Eye,
  EyeOff,
  ExternalLink,
  RefreshCw,
  Trash2,
  Shield,
  Info
} from 'lucide-react';
import Link from 'next/link';

interface BkashSettings {
  storeId: string;
  storeName: string;
  enabled: boolean;
  sandboxMode: boolean;
  configuredAt: string | null;
  hasOwnCredentials: boolean;
  platformConfigured: boolean;
  credentials: {
    appKey: string;
    appSecret: string;
    username: string;
    password: string;
  } | null;
  effectiveSource: 'store' | 'platform' | 'none';
}

interface TestResult {
  success: boolean;
  message: string;
  responseTime?: string;
}

export default function BkashSettingsPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = use(params);
  const router = useRouter();
  
  const [settings, setSettings] = useState<BkashSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<TestResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Form state
  const [enabled, setEnabled] = useState(false);
  const [sandboxMode, setSandboxMode] = useState(true);
  const [appKey, setAppKey] = useState('');
  const [appSecret, setAppSecret] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  
  // Password visibility toggles
  const [showAppSecret, setShowAppSecret] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Fetch current settings
  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch(`/api/stores/${storeId}/bkash-settings`);
      const data = await response.json();
      
      if (response.ok) {
        setSettings(data);
        setEnabled(data.enabled);
        setSandboxMode(data.sandboxMode);
      } else {
        setError(data.error || 'Failed to load settings');
      }
    } catch (_err) {
      setError('Failed to fetch settings');
    } finally {
      setLoading(false);
    }
  }, [storeId]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  async function handleSave() {
    try {
      setSaving(true);
      setError(null);
      
      const updateData: Record<string, unknown> = {
        enabled,
        sandboxMode,
      };
      
      // Only include credentials if they are provided (not empty)
      if (appKey) updateData.appKey = appKey;
      if (appSecret) updateData.appSecret = appSecret;
      if (username) updateData.username = username;
      if (password) updateData.password = password;
      
      const response = await fetch(`/api/stores/${storeId}/bkash-settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updateData),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        // Clear form fields and refresh settings
        setAppKey('');
        setAppSecret('');
        setUsername('');
        setPassword('');
        await fetchSettings();
        setTestResult({ success: true, message: data.message || 'Settings saved successfully!' });
      } else {
        setError(data.error || 'Failed to save settings');
      }
    } catch (_err) {
      setError('Failed to save settings');
    } finally {
      setSaving(false);
    }
  }

  async function handleTest() {
    try {
      setTesting(true);
      setTestResult(null);
      
      const response = await fetch(`/api/stores/${storeId}/bkash-settings/test`, {
        method: 'POST',
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setTestResult(data);
      } else {
        setTestResult({ success: false, message: data.error || 'Test failed' });
      }
    } catch (_err) {
      setTestResult({ success: false, message: 'Failed to test connection' });
    } finally {
      setTesting(false);
    }
  }

  async function handleRemoveCredentials() {
    if (!confirm('Are you sure you want to remove your bKash credentials? The store will use platform defaults if available.')) {
      return;
    }
    
    try {
      setSaving(true);
      
      const response = await fetch(`/api/stores/${storeId}/bkash-settings`, {
        method: 'DELETE',
      });
      
      const data = await response.json();
      
      if (response.ok) {
        await fetchSettings();
        setTestResult({ success: true, message: data.message || 'Credentials removed successfully' });
      } else {
        setError(data.error || 'Failed to remove credentials');
      }
    } catch (_err) {
      setError('Failed to remove credentials');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="container max-w-4xl py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <img 
              src="/bkash-logo.svg" 
              alt="bKash" 
              className="h-8 w-8"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
              }}
            />
            bKash Payment Settings
          </h1>
          <p className="text-muted-foreground mt-1">
            Configure bKash mobile payment for your store
          </p>
        </div>
        <Button variant="outline" onClick={() => router.back()}>
          Back to Settings
        </Button>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <XCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Test Result Alert */}
      {testResult && (
        <Alert variant={testResult.success ? "default" : "destructive"}>
          {testResult.success ? <CheckCircle2 className="h-4 w-4 text-green-500" /> : <XCircle className="h-4 w-4" />}
          <AlertTitle>{testResult.success ? 'Success' : 'Failed'}</AlertTitle>
          <AlertDescription>
            {testResult.message}
            {testResult.responseTime && (
              <span className="ml-2 text-sm text-muted-foreground">
                (Response time: {testResult.responseTime})
              </span>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Current Status Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Integration Status</span>
            <Badge variant={settings?.hasOwnCredentials || settings?.platformConfigured ? "default" : "secondary"}>
              {settings?.effectiveSource === 'store' ? 'Store Credentials' : 
               settings?.effectiveSource === 'platform' ? 'Platform Credentials' : 
               'Not Configured'}
            </Badge>
          </CardTitle>
          <CardDescription>
            Current bKash integration status for your store
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="flex items-center gap-3 p-4 border rounded-lg">
              {settings?.enabled ? (
                <CheckCircle2 className="h-5 w-5 text-green-500" />
              ) : (
                <XCircle className="h-5 w-5 text-muted-foreground" />
              )}
              <div>
                <div className="font-medium">bKash Enabled</div>
                <div className="text-sm text-muted-foreground">
                  {settings?.enabled ? 'Active' : 'Disabled'}
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-3 p-4 border rounded-lg">
              <AlertCircle className={`h-5 w-5 ${settings?.sandboxMode ? 'text-yellow-500' : 'text-green-500'}`} />
              <div>
                <div className="font-medium">Environment</div>
                <div className="text-sm text-muted-foreground">
                  {settings?.sandboxMode ? 'Sandbox (Testing)' : 'Production'}
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-3 p-4 border rounded-lg">
              <Shield className="h-5 w-5 text-blue-500" />
              <div>
                <div className="font-medium">Credentials</div>
                <div className="text-sm text-muted-foreground">
                  {settings?.hasOwnCredentials ? 'Store-specific' : 
                   settings?.platformConfigured ? 'Using platform' : 'Not set'}
                </div>
              </div>
            </div>
          </div>

          {settings?.configuredAt && (
            <p className="text-sm text-muted-foreground">
              Last configured: {new Date(settings.configuredAt).toLocaleString()}
            </p>
          )}
        </CardContent>
        <CardFooter className="gap-2">
          <Button onClick={handleTest} disabled={testing} variant="outline">
            {testing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <TestTube className="h-4 w-4 mr-2" />}
            Test Connection
          </Button>
          <Button onClick={fetchSettings} variant="ghost">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </CardFooter>
      </Card>

      {/* Settings Tabs */}
      <Tabs defaultValue="settings" className="space-y-4">
        <TabsList>
          <TabsTrigger value="settings">Settings</TabsTrigger>
          <TabsTrigger value="credentials">Credentials</TabsTrigger>
          <TabsTrigger value="help">Help & Documentation</TabsTrigger>
        </TabsList>

        {/* Basic Settings Tab */}
        <TabsContent value="settings">
          <Card>
            <CardHeader>
              <CardTitle>Basic Settings</CardTitle>
              <CardDescription>
                Enable or disable bKash payments and set the environment
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="enabled">Enable bKash Payments</Label>
                  <p className="text-sm text-muted-foreground">
                    Allow customers to pay using bKash mobile wallet
                  </p>
                </div>
                <Switch
                  id="enabled"
                  checked={enabled}
                  onCheckedChange={setEnabled}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="sandbox">Sandbox Mode</Label>
                  <p className="text-sm text-muted-foreground">
                    Use sandbox environment for testing (no real transactions)
                  </p>
                </div>
                <Switch
                  id="sandbox"
                  checked={sandboxMode}
                  onCheckedChange={setSandboxMode}
                />
              </div>

              {!sandboxMode && (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Production Mode</AlertTitle>
                  <AlertDescription>
                    You are about to enable production mode. Real transactions will be processed.
                    Make sure you have valid production credentials.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
            <CardFooter>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                Save Settings
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>

        {/* Credentials Tab */}
        <TabsContent value="credentials">
          <Card>
            <CardHeader>
              <CardTitle>API Credentials</CardTitle>
              <CardDescription>
                Enter your bKash merchant API credentials. These are securely encrypted.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Current credentials display */}
              {settings?.hasOwnCredentials && settings?.credentials && (
                <div className="p-4 bg-muted rounded-lg space-y-2">
                  <p className="text-sm font-medium">Current Credentials (masked):</p>
                  <div className="grid gap-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">App Key:</span>
                      <code className="font-mono">{settings.credentials.appKey}</code>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">App Secret:</span>
                      <code className="font-mono">{settings.credentials.appSecret}</code>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Username:</span>
                      <code className="font-mono">{settings.credentials.username}</code>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Password:</span>
                      <code className="font-mono">{settings.credentials.password}</code>
                    </div>
                  </div>
                </div>
              )}

              <Alert>
                <Info className="h-4 w-4" />
                <AlertTitle>Update Credentials</AlertTitle>
                <AlertDescription>
                  Leave fields empty to keep existing values. Fill in only the fields you want to change.
                </AlertDescription>
              </Alert>

              <div className="grid gap-4">
                <div className="space-y-2">
                  <Label htmlFor="appKey">App Key</Label>
                  <Input
                    id="appKey"
                    placeholder="Enter your bKash App Key"
                    value={appKey}
                    onChange={(e) => setAppKey(e.target.value)}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="appSecret">App Secret</Label>
                  <div className="relative">
                    <Input
                      id="appSecret"
                      type={showAppSecret ? 'text' : 'password'}
                      placeholder="Enter your bKash App Secret"
                      value={appSecret}
                      onChange={(e) => setAppSecret(e.target.value)}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8"
                      onClick={() => setShowAppSecret(!showAppSecret)}
                    >
                      {showAppSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="username">Username</Label>
                  <Input
                    id="username"
                    placeholder="Enter your bKash Username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter your bKash Password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex justify-between">
              <Button onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                Save Credentials
              </Button>
              
              {settings?.hasOwnCredentials && (
                <Button variant="destructive" onClick={handleRemoveCredentials} disabled={saving}>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Remove Credentials
                </Button>
              )}
            </CardFooter>
          </Card>
        </TabsContent>

        {/* Help Tab */}
        <TabsContent value="help">
          <Card>
            <CardHeader>
              <CardTitle>Getting Started with bKash</CardTitle>
              <CardDescription>
                Follow these steps to set up bKash payments for your store
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex gap-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
                    1
                  </div>
                  <div>
                    <h4 className="font-medium">Register as a bKash Merchant</h4>
                    <p className="text-sm text-muted-foreground mt-1">
                      Visit the bKash Merchant Portal and apply for merchant access.
                    </p>
                    <Link 
                      href="https://merchant.bka.sh" 
                      target="_blank"
                      className="text-sm text-primary hover:underline inline-flex items-center gap-1 mt-1"
                    >
                      Go to Merchant Portal <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
                
                <div className="flex gap-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
                    2
                  </div>
                  <div>
                    <h4 className="font-medium">Get API Credentials</h4>
                    <p className="text-sm text-muted-foreground mt-1">
                      After approval, you&apos;ll receive your API credentials including App Key, App Secret, Username, and Password.
                    </p>
                  </div>
                </div>
                
                <div className="flex gap-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
                    3
                  </div>
                  <div>
                    <h4 className="font-medium">Test in Sandbox</h4>
                    <p className="text-sm text-muted-foreground mt-1">
                      Use sandbox mode to test your integration without real transactions.
                    </p>
                    <div className="mt-2 p-3 bg-muted rounded text-sm space-y-1">
                      <p><strong>Test Wallet:</strong> 01770618575</p>
                      <p><strong>Test OTP:</strong> 123456</p>
                      <p><strong>Test PIN:</strong> 12121</p>
                    </div>
                  </div>
                </div>
                
                <div className="flex gap-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
                    4
                  </div>
                  <div>
                    <h4 className="font-medium">Go Live</h4>
                    <p className="text-sm text-muted-foreground mt-1">
                      Once testing is complete, disable sandbox mode and enter your production credentials.
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-medium mb-2">Useful Links</h4>
                <div className="space-y-2">
                  <Link 
                    href="https://developer.bka.sh/docs" 
                    target="_blank"
                    className="text-sm text-primary hover:underline flex items-center gap-1"
                  >
                    bKash API Documentation <ExternalLink className="h-3 w-3" />
                  </Link>
                  <Link 
                    href="https://developer.bka.sh/reference" 
                    target="_blank"
                    className="text-sm text-primary hover:underline flex items-center gap-1"
                  >
                    API Reference <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
