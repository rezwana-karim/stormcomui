/**
 * Store Integrations List Component
 * 
 * Displays available integrations for a specific store with configuration options.
 */

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle, Settings, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface StoreIntegrationsListProps {
  store: {
    id: string;
    name: string;
    slug: string;
    bkashEnabled: boolean;
    bkashSandboxMode: boolean | null;
    bkashConfiguredAt: Date | null;
  };
}

interface Integration {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: 'payment' | 'shipping' | 'marketing' | 'analytics';
  enabled: boolean;
  configured: boolean;
  configUrl: string;
  sandboxMode?: boolean;
}

export function StoreIntegrationsList({ store }: StoreIntegrationsListProps) {
  const [integrations] = useState<Integration[]>([
    {
      id: 'bkash',
      name: 'bKash',
      description: 'Accept mobile payments via bKash',
      icon: '💳',
      category: 'payment',
      enabled: store.bkashEnabled,
      configured: !!store.bkashConfiguredAt,
      configUrl: `/dashboard/stores/${store.id}/settings/payments/bkash`,
      sandboxMode: store.bkashSandboxMode ?? undefined,
    },
    // More integrations can be added here
    {
      id: 'stripe',
      name: 'Stripe',
      description: 'Accept credit card payments',
      icon: '💰',
      category: 'payment',
      enabled: false,
      configured: false,
      configUrl: '#',
    },
    {
      id: 'ssl-commerz',
      name: 'SSL Commerz',
      description: 'Bangladesh payment gateway',
      icon: '🔐',
      category: 'payment',
      enabled: false,
      configured: false,
      configUrl: '#',
    },
  ]);

  const categories = [
    { id: 'payment', name: 'Payment Gateways', icon: '💳' },
    { id: 'shipping', name: 'Shipping', icon: '📦' },
    { id: 'marketing', name: 'Marketing', icon: '📧' },
    { id: 'analytics', name: 'Analytics', icon: '📊' },
  ];

  return (
    <div className="space-y-8">
      {categories.map((category) => {
        const categoryIntegrations = integrations.filter(
          (i) => i.category === category.id
        );

        if (categoryIntegrations.length === 0) return null;

        const connectedCount = categoryIntegrations.filter((i) => i.enabled).length;

        return (
          <div key={category.id} className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold flex items-center gap-2">
                  <span>{category.icon}</span>
                  <span>{category.name}</span>
                </h2>
                <p className="text-sm text-muted-foreground">
                  {connectedCount} of {categoryIntegrations.length} connected
                </p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {categoryIntegrations.map((integration) => (
                <Card key={integration.id} className="relative">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="text-3xl">{integration.icon}</div>
                        <div>
                          <CardTitle className="text-lg">{integration.name}</CardTitle>
                          {integration.enabled ? (
                            <Badge variant="default" className="mt-1">
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Active
                            </Badge>
                          ) : integration.configured ? (
                            <Badge variant="secondary" className="mt-1">
                              <XCircle className="h-3 w-3 mr-1" />
                              Inactive
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="mt-1">
                              Not Configured
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pb-3">
                    <CardDescription>{integration.description}</CardDescription>
                    {integration.sandboxMode !== undefined && (
                      <p className="text-xs text-muted-foreground mt-2">
                        Mode: {integration.sandboxMode ? 'Sandbox' : 'Production'}
                      </p>
                    )}
                  </CardContent>
                  <CardFooter>
                    {integration.configUrl === '#' ? (
                      <Button variant="outline" size="sm" disabled className="w-full">
                        Coming Soon
                      </Button>
                    ) : (
                      <Button
                        variant={integration.configured ? 'outline' : 'default'}
                        size="sm"
                        className="w-full"
                        asChild
                      >
                        <Link href={integration.configUrl}>
                          <Settings className="h-4 w-4 mr-2" />
                          {integration.configured ? 'Configure' : 'Set Up'}
                        </Link>
                      </Button>
                    )}
                  </CardFooter>
                </Card>
              ))}
            </div>
          </div>
        );
      })}

      <div className="rounded-lg border border-dashed p-6 text-center">
        <p className="text-sm text-muted-foreground">
          More integrations coming soon. Need a specific integration?{' '}
          <a href="#" className="text-primary hover:underline">
            Let us know
          </a>
        </p>
      </div>
    </div>
  );
}
