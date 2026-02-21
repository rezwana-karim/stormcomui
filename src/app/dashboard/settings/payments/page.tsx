/**
 * Payment Settings Page
 * Manage payment gateway configurations for the store
 */

'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { LucideIcon } from 'lucide-react';
import { CreditCard, Wallet, DollarSign, CheckCircle2, XCircle, Loader2, History } from 'lucide-react';
import Link from 'next/link';

interface PaymentGatewayField {
  name: string;
  label: string;
  type: string;
  required: boolean;
}

interface PaymentGatewayConfig {
  id?: string;
  gateway: string;
  isActive: boolean;
  isTestMode: boolean;
  config: Record<string, unknown>;
}

interface PaymentGatewayDef {
  id: string;
  name: string;
  description: string;
  icon: LucideIcon;
  color: string;
  fields: PaymentGatewayField[];
}

const paymentGateways = [
  {
    id: 'SSLCOMMERZ',
    name: 'SSLCommerz',
    description: 'Cards, Mobile Banking & More',
    icon: CreditCard,
    color: 'from-red-500 to-orange-500',
    fields: [
      { name: 'storeId', label: 'Store ID', type: 'text', required: true },
      { name: 'storePassword', label: 'Store Password', type: 'password', required: true },
    ],
  },
  {
    id: 'BKASH',
    name: 'bKash',
    description: 'Mobile Banking',
    icon: Wallet,
    color: 'from-pink-500 to-rose-500',
    fields: [
      { name: 'appKey', label: 'App Key', type: 'text', required: true },
      { name: 'appSecret', label: 'App Secret', type: 'password', required: true },
      { name: 'username', label: 'Username', type: 'text', required: true },
      { name: 'password', label: 'Password', type: 'password', required: true },
    ],
  },
  {
    id: 'NAGAD',
    name: 'Nagad',
    description: 'Mobile Banking',
    icon: DollarSign,
    color: 'from-orange-500 to-amber-500',
    fields: [
      { name: 'merchantId', label: 'Merchant ID', type: 'text', required: true },
      { name: 'privateKey', label: 'Private Key', type: 'textarea', required: true },
      { name: 'publicKey', label: 'Public Key', type: 'textarea', required: true },
    ],
  },
];

export default function PaymentSettingsPage() {
  const { data: _session } = useSession();
  const { toast } = useToast();
  const [configurations, setConfigurations] = useState<PaymentGatewayConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [configDialog, setConfigDialog] = useState<{ open: boolean; gateway?: PaymentGatewayDef }>({
    open: false,
  });
  const [formData, setFormData] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchConfigurations();
  }, []);

  const fetchConfigurations = async () => {
    try {
      const response = await fetch('/api/payments/configurations', {
        credentials: 'include',
      });
      if (response.ok) {
        const data = await response.json();
        setConfigurations(data.configurations || []);
      }
    } catch (_error) {
      console.error('Failed to fetch configurations:', _error);
    } finally {
      setLoading(false);
    }
  };

  const openConfigDialog = (gateway: PaymentGatewayDef) => {
    const existingConfig = configurations.find((c) => c.gateway === gateway.id);
    setFormData(existingConfig?.config || {});
    setConfigDialog({ open: true, gateway });
  };

  const handleSaveConfiguration = async () => {
    if (!configDialog.gateway) return;

    try {
      setSaving(true);

      const response = await fetch('/api/payments/configurations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gateway: configDialog.gateway.id,
          isActive: true,
          isTestMode: true,
          config: formData,
        }),
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: `${configDialog.gateway.name} configured successfully`,
        });
        await fetchConfigurations();
        setConfigDialog({ open: false });
      } else {
        throw new Error('Failed to save configuration');
      }
    } catch (_error) {
      toast({
        title: 'Error',
        description: _error instanceof Error ? _error.message : 'Failed to save configuration',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleGateway = async (gateway: string, isActive: boolean) => {
    try {
      const response = await fetch('/api/payments/configurations/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gateway, isActive }),
      });

      if (response.ok) {
        toast({
          title: isActive ? 'Gateway Enabled' : 'Gateway Disabled',
          description: `Payment gateway has been ${isActive ? 'enabled' : 'disabled'}`,
        });
        await fetchConfigurations();
      }
    } catch (_error) {
      toast({
        title: 'Error',
        description: 'Failed to toggle gateway',
        variant: 'destructive',
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Payment Settings</h1>
          <p className="text-muted-foreground mt-2">
            Configure payment gateways to accept payments from your customers
          </p>
        </div>
        <Button asChild>
          <Link href="/dashboard/settings/payments/transactions">
            <History className="mr-2 h-4 w-4" />
            View Transactions
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {paymentGateways.map((gateway) => {
          const config = configurations.find((c) => c.gateway === gateway.id);
          const isConfigured = !!config;
          const isActive = config?.isActive || false;
          const Icon = gateway.icon;

          return (
            <Card key={gateway.id} className="p-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br ${gateway.color}`}
                    >
                      <Icon className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold">{gateway.name}</h3>
                      <p className="text-sm text-muted-foreground">{gateway.description}</p>
                    </div>
                  </div>
                  {isConfigured && (
                    <Switch checked={isActive} onCheckedChange={(checked) => toggleGateway(gateway.id, checked)} />
                  )}
                </div>

                {isConfigured ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                      <span className="text-sm font-medium">Configured</span>
                      {config.isTestMode && (
                        <Badge variant="outline" className="ml-auto">
                          Test Mode
                        </Badge>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => openConfigDialog(gateway)} className="flex-1">
                        Edit Settings
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        onClick={() => {
                          // TODO: Test configuration
                          toast({ title: 'Test Payment', description: 'Test functionality coming soon' });
                        }}
                      >
                        Test
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <XCircle className="h-4 w-4" />
                      <span className="text-sm">Not configured</span>
                    </div>
                    <Button size="sm" onClick={() => openConfigDialog(gateway)} className="w-full">
                      Configure {gateway.name}
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Configuration Dialog */}
      <Dialog open={configDialog.open} onOpenChange={(open) => setConfigDialog({ open })}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Configure {configDialog.gateway?.name}</DialogTitle>
            <DialogDescription>
              Enter your {configDialog.gateway?.name} credentials to enable payment processing
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {configDialog.gateway?.fields.map((field: PaymentGatewayField) => (
              <div key={field.name} className="space-y-2">
                <Label htmlFor={field.name}>
                  {field.label}
                  {field.required && <span className="text-red-500">*</span>}
                </Label>
                {field.type === 'textarea' ? (
                  <textarea
                    id={field.name}
                    className="w-full min-h-[100px] px-3 py-2 border rounded-md"
                    value={(formData[field.name] as string) || ''}
                    onChange={(e) => setFormData({ ...formData, [field.name]: e.target.value })}
                    required={field.required}
                  />
                ) : (
                  <Input
                    id={field.name}
                    type={field.type}
                    value={(formData[field.name] as string) || ''}
                    onChange={(e) => setFormData({ ...formData, [field.name]: e.target.value })}
                    required={field.required}
                  />
                )}
              </div>
            ))}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setConfigDialog({ open: false })} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleSaveConfiguration} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Configuration'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
