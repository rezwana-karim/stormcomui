'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { 
  IconTruck, 
  IconSettings, 
  IconTestPipe, 
  IconCheck, 
  IconX, 
  IconLoader2,
  IconExternalLink,
  IconInfoCircle,
  IconShieldCheck
} from '@tabler/icons-react';

interface PathaoConfig {
  pathaoClientId: string;
  pathaoClientSecret: string;
  pathaoRefreshToken: string;
  pathaoStoreId: string;
  pathaoMode: 'sandbox' | 'production';
}

interface PathaoStore {
  store_id: number;
  store_name: string;
  store_address: string;
  city_id: number;
  zone_id: number;
  hub_id: number;
  is_active: number;
}

export default function PathaoIntegrationPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [stores, setStores] = useState<PathaoStore[]>([]);
  const [loadingStores, setLoadingStores] = useState(false);
  
  const [config, setConfig] = useState<PathaoConfig>({
    pathaoClientId: '',
    pathaoClientSecret: '',
    pathaoRefreshToken: '',
    pathaoStoreId: '',
    pathaoMode: 'sandbox',
  });

  const [organizationId, setOrganizationId] = useState<string>('');

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const res = await fetch('/api/stores/current/pathao-config', {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        setConfig({
          pathaoClientId: data.pathaoClientId || '',
          pathaoClientSecret: data.pathaoClientSecret || '',
          pathaoRefreshToken: data.pathaoRefreshToken || '',
          pathaoStoreId: data.pathaoStoreId?.toString() || '',
          pathaoMode: data.pathaoMode || 'sandbox',
        });
        setOrganizationId(data.organizationId || '');
      }
    } catch (error) {
      console.error('Failed to fetch Pathao config:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveConfig = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/stores/current/pathao-config', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          pathaoClientId: config.pathaoClientId || null,
          pathaoClientSecret: config.pathaoClientSecret || null,
          pathaoRefreshToken: config.pathaoRefreshToken || null,
          pathaoStoreId: config.pathaoStoreId ? parseInt(config.pathaoStoreId) : null,
          pathaoMode: config.pathaoMode,
        }),
      });
      
      if (res.ok) {
        setTestResult({ success: true, message: 'Configuration saved successfully!' });
      } else {
        const error = await res.json();
        setTestResult({ success: false, message: error.error || 'Failed to save configuration' });
      }
    } catch (_error) {
      setTestResult({ success: false, message: 'Network error. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const testConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch(`/api/shipping/pathao/auth?organizationId=${organizationId}`, {
        credentials: 'include',
      });
      const data = await res.json();
      
      if (res.ok && data.success) {
        setTestResult({ success: true, message: 'Connection successful! Pathao API is working.' });
        // Try to fetch stores after successful auth
        fetchPathaoStores();
      } else {
        setTestResult({ success: false, message: data.error || 'Connection failed' });
      }
    } catch (_error) {
      setTestResult({ success: false, message: 'Failed to connect to Pathao API' });
    } finally {
      setTesting(false);
    }
  };

  const fetchPathaoStores = async () => {
    setLoadingStores(true);
    try {
      const res = await fetch(`/api/shipping/pathao/stores?organizationId=${organizationId}`, {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        setStores(data.stores || []);
      }
    } catch (error) {
      console.error('Failed to fetch Pathao stores:', error);
    } finally {
      setLoadingStores(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <IconLoader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <IconTruck className="h-8 w-8" />
            Pathao Courier Integration
          </h1>
          <p className="text-muted-foreground mt-1">
            Configure Pathao Courier for Bangladesh shipping and delivery
          </p>
        </div>
        <Badge variant={config.pathaoMode === 'production' ? 'default' : 'secondary'}>
          {config.pathaoMode === 'production' ? 'Production' : 'Sandbox'}
        </Badge>
      </div>

      {/* Info Alert */}
      <Alert>
        <IconInfoCircle className="h-4 w-4" />
        <AlertTitle>About Pathao Courier</AlertTitle>
        <AlertDescription>
          Pathao is Bangladesh&apos;s leading logistics provider with 40% market share. 
          Get your API credentials from the{' '}
          <a 
            href="https://merchant.pathao.com/courier/developer-api" 
            target="_blank" 
            rel="noopener noreferrer"
            className="underline font-medium"
          >
            Pathao Merchant Portal <IconExternalLink className="inline h-3 w-3" />
          </a>
        </AlertDescription>
      </Alert>

      <Tabs defaultValue="credentials" className="space-y-4">
        <TabsList>
          <TabsTrigger value="credentials" className="flex items-center gap-2">
            <IconShieldCheck className="h-4 w-4" />
            API Credentials
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center gap-2">
            <IconSettings className="h-4 w-4" />
            Settings
          </TabsTrigger>
          <TabsTrigger value="test" className="flex items-center gap-2">
            <IconTestPipe className="h-4 w-4" />
            Test Connection
          </TabsTrigger>
        </TabsList>

        {/* Credentials Tab */}
        <TabsContent value="credentials">
          <Card>
            <CardHeader>
              <CardTitle>API Credentials</CardTitle>
              <CardDescription>
                Enter your Pathao API credentials. These are securely stored and encrypted.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="clientId">Client ID</Label>
                  <Input
                    id="clientId"
                    placeholder="Enter your Pathao Client ID"
                    value={config.pathaoClientId}
                    onChange={(e) => setConfig({ ...config, pathaoClientId: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="clientSecret">Client Secret</Label>
                  <Input
                    id="clientSecret"
                    type="password"
                    placeholder="Enter your Pathao Client Secret"
                    value={config.pathaoClientSecret}
                    onChange={(e) => setConfig({ ...config, pathaoClientSecret: e.target.value })}
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="refreshToken">Refresh Token</Label>
                <Input
                  id="refreshToken"
                  type="password"
                  placeholder="Enter your Pathao Refresh Token"
                  value={config.pathaoRefreshToken}
                  onChange={(e) => setConfig({ ...config, pathaoRefreshToken: e.target.value })}
                />
                <p className="text-sm text-muted-foreground">
                  The refresh token is used to generate access tokens automatically.
                </p>
              </div>

              <Separator />

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="mode">Environment</Label>
                  <Select
                    value={config.pathaoMode}
                    onValueChange={(value: 'sandbox' | 'production') => 
                      setConfig({ ...config, pathaoMode: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select environment" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sandbox">
                        🧪 Sandbox (Testing)
                      </SelectItem>
                      <SelectItem value="production">
                        🚀 Production (Live)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="storeId">Pickup Store ID</Label>
                  {stores.length > 0 ? (
                    <Select
                      value={config.pathaoStoreId}
                      onValueChange={(value) => setConfig({ ...config, pathaoStoreId: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select pickup store" />
                      </SelectTrigger>
                      <SelectContent>
                        {stores.map((store) => (
                          <SelectItem key={store.store_id} value={store.store_id.toString()}>
                            {store.store_name} - {store.store_address}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input
                      id="storeId"
                      type="number"
                      placeholder="Enter Pathao Store ID"
                      value={config.pathaoStoreId}
                      onChange={(e) => setConfig({ ...config, pathaoStoreId: e.target.value })}
                    />
                  )}
                  <p className="text-sm text-muted-foreground">
                    Your pickup location ID from Pathao dashboard.
                  </p>
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex justify-between">
              <Button variant="outline" onClick={fetchPathaoStores} disabled={loadingStores}>
                {loadingStores ? (
                  <>
                    <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
                    Loading Stores...
                  </>
                ) : (
                  'Refresh Pickup Stores'
                )}
              </Button>
              <Button onClick={saveConfig} disabled={saving}>
                {saving ? (
                  <>
                    <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Configuration'
                )}
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings">
          <Card>
            <CardHeader>
              <CardTitle>Shipping Settings</CardTitle>
              <CardDescription>
                Configure default shipping options for Pathao deliveries.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-4">
                  <h4 className="font-medium">Delivery Types</h4>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">Normal Delivery</p>
                        <p className="text-sm text-muted-foreground">2-5 business days</p>
                      </div>
                      <Badge>Active</Badge>
                    </div>
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">On-Demand Delivery</p>
                        <p className="text-sm text-muted-foreground">Same day (Dhaka only)</p>
                      </div>
                      <Badge variant="outline">Available</Badge>
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <h4 className="font-medium">Item Types</h4>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <span>📄 Document</span>
                      <span className="text-sm text-muted-foreground">Type 1</span>
                    </div>
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <span>📦 Parcel</span>
                      <span className="text-sm text-muted-foreground">Type 2</span>
                    </div>
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <span>🔮 Fragile</span>
                      <span className="text-sm text-muted-foreground">Type 3</span>
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h4 className="font-medium">Pricing Information</h4>
                <div className="bg-muted/50 p-4 rounded-lg space-y-2 text-sm">
                  <p>• <strong>COD Fee:</strong> 1% of collected amount</p>
                  <p>• <strong>Extra Weight:</strong> ৳15/kg (Same City), ৳25/kg (Other)</p>
                  <p>• <strong>Min Amount:</strong> ৳10 BDT</p>
                  <p>• <strong>Max Amount:</strong> ৳500,000 BDT</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Test Tab */}
        <TabsContent value="test">
          <Card>
            <CardHeader>
              <CardTitle>Test Connection</CardTitle>
              <CardDescription>
                Verify your Pathao API credentials are working correctly.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {testResult && (
                <Alert variant={testResult.success ? 'default' : 'destructive'}>
                  {testResult.success ? (
                    <IconCheck className="h-4 w-4" />
                  ) : (
                    <IconX className="h-4 w-4" />
                  )}
                  <AlertTitle>{testResult.success ? 'Success' : 'Error'}</AlertTitle>
                  <AlertDescription>{testResult.message}</AlertDescription>
                </Alert>
              )}

              <div className="flex flex-col gap-4">
                <Button 
                  onClick={testConnection} 
                  disabled={testing || !config.pathaoClientId}
                  className="w-full md:w-auto"
                >
                  {testing ? (
                    <>
                      <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
                      Testing Connection...
                    </>
                  ) : (
                    <>
                      <IconTestPipe className="mr-2 h-4 w-4" />
                      Test API Connection
                    </>
                  )}
                </Button>

                {!config.pathaoClientId && (
                  <p className="text-sm text-muted-foreground">
                    Please enter your API credentials first before testing.
                  </p>
                )}
              </div>

              <Separator />

              <div className="space-y-4">
                <h4 className="font-medium">API Endpoints Status</h4>
                <div className="grid gap-2">
                  <div className="flex items-center justify-between p-2 border rounded">
                    <span className="text-sm">Authentication</span>
                    <Badge variant={testResult?.success ? 'default' : 'outline'}>
                      {testResult?.success ? 'Connected' : 'Not Tested'}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between p-2 border rounded">
                    <span className="text-sm">Cities API</span>
                    <Badge variant="outline">Available</Badge>
                  </div>
                  <div className="flex items-center justify-between p-2 border rounded">
                    <span className="text-sm">Price Calculation</span>
                    <Badge variant="outline">Available</Badge>
                  </div>
                  <div className="flex items-center justify-between p-2 border rounded">
                    <span className="text-sm">Order Creation</span>
                    <Badge variant="outline">Available</Badge>
                  </div>
                  <div className="flex items-center justify-between p-2 border rounded">
                    <span className="text-sm">Tracking</span>
                    <Badge variant="outline">Available</Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Test Card Numbers for Sandbox */}
      {config.pathaoMode === 'sandbox' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IconTestPipe className="h-5 w-5" />
              Sandbox Testing Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Use the sandbox environment for testing. All transactions are simulated.
              </p>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="p-4 bg-muted rounded-lg">
                  <h4 className="font-medium mb-2">Sandbox URLs</h4>
                  <p className="text-sm font-mono">https://hermes-api.p-stageenv.xyz</p>
                </div>
                <div className="p-4 bg-muted rounded-lg">
                  <h4 className="font-medium mb-2">Get Sandbox Credentials</h4>
                  <a 
                    href="https://merchant-hermes.p-stageenv.xyz/register"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary underline flex items-center gap-1"
                  >
                    Register for Sandbox <IconExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
