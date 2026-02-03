/**
 * Facebook Integration Regional Status Component
 * 
 * Displays regional availability information for Facebook Commerce features.
 * Shows which features are available/unavailable based on the store's country.
 */

'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Globe,
  ExternalLink,
  ChevronDown,
  Zap,
  MessageCircle,
  BarChart3,
  ShoppingBag,
  Info,
} from 'lucide-react';
import { useState } from 'react';
import {
  getRegionConfig,
  getAvailableFeatures,
  getUnavailableFeatures,
  getCommerceStatusMessage,
  getRecommendedSetupSteps,
} from '@/lib/integrations/facebook/region-config';

interface RegionalStatusProps {
  countryCode: string;
  /** Show expanded view with all details */
  expanded?: boolean;
  /** Whether commerce features (orders, checkout) are being used */
  commerceAttempted?: boolean;
}

export function RegionalStatus({ 
  countryCode, 
  expanded = false,
  commerceAttempted = false,
}: RegionalStatusProps) {
  const [isOpen, setIsOpen] = useState(expanded);
  const config = getRegionConfig(countryCode);
  const status = getCommerceStatusMessage(countryCode);
  const availableFeatures = getAvailableFeatures(countryCode);
  const unavailableFeatures = getUnavailableFeatures(countryCode);
  const setupSteps = getRecommendedSetupSteps(countryCode);

  // Show warning alert if commerce was attempted but not available
  const showCommerceWarning = commerceAttempted && !config.shopEnabled;

  return (
    <div className="space-y-4">
      {/* Warning Alert for Commerce Unavailability */}
      {showCommerceWarning && (
        <Alert variant="destructive" className="border-orange-500 bg-orange-50 dark:bg-orange-950/20">
          <AlertTriangle className="h-4 w-4 text-orange-600" />
          <AlertTitle className="text-orange-800 dark:text-orange-200">
            Facebook Commerce Not Available in {config.countryName}
          </AlertTitle>
          <AlertDescription className="text-orange-700 dark:text-orange-300">
            Facebook Shops, Instagram Shopping, and Commerce Manager orders are not available 
            in your region. You can still use Meta Pixel, Conversions API, and Messenger integration.
          </AlertDescription>
        </Alert>
      )}

      {/* Regional Status Card */}
      <Card>
        <Collapsible open={isOpen} onOpenChange={setIsOpen}>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900">
                  <Globe className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    Regional Availability
                    <Badge variant={
                      status.type === 'success' ? 'default' :
                      status.type === 'warning' ? 'secondary' : 'destructive'
                    }>
                      {config.countryName}
                    </Badge>
                  </CardTitle>
                  <CardDescription className="text-sm">
                    {status.title}
                  </CardDescription>
                </div>
              </div>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" size="sm">
                  <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </Button>
              </CollapsibleTrigger>
            </div>
          </CardHeader>

          <CollapsibleContent>
            <CardContent className="space-y-4 pt-0">
              {/* Status Message */}
              <Alert variant={
                status.type === 'success' ? 'default' :
                status.type === 'warning' ? 'default' : 'destructive'
              }>
                {status.type === 'success' ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : status.type === 'warning' ? (
                  <AlertTriangle className="h-4 w-4" />
                ) : (
                  <Info className="h-4 w-4" />
                )}
                <AlertTitle>Strategy: {config.recommendedStrategy.replace('_', ' ').toUpperCase()}</AlertTitle>
                <AlertDescription>
                  {config.strategyDescription}
                </AlertDescription>
              </Alert>

              <Separator />

              {/* Feature Availability Grid */}
              <div className="grid gap-4 md:grid-cols-2">
                {/* Available Features */}
                <div className="space-y-2">
                  <h4 className="font-medium text-sm flex items-center gap-2 text-green-700 dark:text-green-400">
                    <CheckCircle2 className="h-4 w-4" />
                    Available Features
                  </h4>
                  <ul className="space-y-1">
                    {availableFeatures.map((feature) => (
                      <li key={feature} className="text-sm flex items-center gap-2 text-muted-foreground">
                        <CheckCircle2 className="h-3 w-3 text-green-600" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Unavailable Features */}
                {unavailableFeatures.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-medium text-sm flex items-center gap-2 text-red-700 dark:text-red-400">
                      <XCircle className="h-4 w-4" />
                      Not Available
                    </h4>
                    <ul className="space-y-1">
                      {unavailableFeatures.map((feature) => (
                        <li key={feature} className="text-sm flex items-center gap-2 text-muted-foreground">
                          <XCircle className="h-3 w-3 text-red-500" />
                          {feature}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <Separator />

              {/* Recommended Setup Steps */}
              <div className="space-y-2">
                <h4 className="font-medium text-sm">Recommended Setup for {config.countryName}</h4>
                <ol className="space-y-1 list-decimal list-inside">
                  {setupSteps.slice(0, 5).map((step, idx) => (
                    <li key={idx} className="text-sm text-muted-foreground">
                      {step}
                    </li>
                  ))}
                </ol>
              </div>

              <Separator />

              {/* Quick Action Cards */}
              <div className="grid gap-3 md:grid-cols-3">
                {config.pixelEnabled && (
                  <QuickActionCard
                    icon={<BarChart3 className="h-4 w-4" />}
                    title="Meta Pixel"
                    description="Track conversions"
                    available
                  />
                )}
                {config.messengerEnabled && (
                  <QuickActionCard
                    icon={<MessageCircle className="h-4 w-4" />}
                    title="Messenger"
                    description="Customer chat"
                    available
                  />
                )}
                <QuickActionCard
                  icon={<ShoppingBag className="h-4 w-4" />}
                  title="Facebook Shop"
                  description={config.shopEnabled ? "Available" : "Not in region"}
                  available={config.shopEnabled}
                />
              </div>

              {/* External Links */}
              <div className="flex flex-wrap gap-2 pt-2">
                <Button variant="outline" size="sm" asChild>
                  <a
                    href="https://www.facebook.com/business/help/211956363753509"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="mr-2 h-3 w-3" />
                    Commerce Availability
                  </a>
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <a
                    href="https://developers.facebook.com/docs/marketing-api/conversions-api"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Zap className="mr-2 h-3 w-3" />
                    Conversions API Docs
                  </a>
                </Button>
              </div>
            </CardContent>
          </CollapsibleContent>
        </Collapsible>
      </Card>
    </div>
  );
}

/**
 * Quick Action Card for feature status
 */
function QuickActionCard({
  icon,
  title,
  description,
  available,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  available: boolean;
}) {
  return (
    <div className={`
      flex items-center gap-3 rounded-lg border p-3 
      ${available 
        ? 'border-green-200 bg-green-50 dark:border-green-900 dark:bg-green-950/20' 
        : 'border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900/20 opacity-60'
      }
    `}>
      <div className={`
        flex h-8 w-8 items-center justify-center rounded-full
        ${available 
          ? 'bg-green-100 text-green-600 dark:bg-green-900 dark:text-green-400' 
          : 'bg-gray-100 text-gray-400 dark:bg-gray-800'
        }
      `}>
        {icon}
      </div>
      <div>
        <div className="text-sm font-medium">{title}</div>
        <div className="text-xs text-muted-foreground">{description}</div>
      </div>
      {available ? (
        <CheckCircle2 className="ml-auto h-4 w-4 text-green-600" />
      ) : (
        <XCircle className="ml-auto h-4 w-4 text-gray-400" />
      )}
    </div>
  );
}

/**
 * Simplified inline regional status badge
 */
export function RegionalStatusBadge({ countryCode }: { countryCode: string }) {
  const config = getRegionConfig(countryCode);
  
  return (
    <Badge 
      variant={config.shopEnabled ? 'default' : 'secondary'}
      className={`gap-1 ${!config.shopEnabled ? 'border-orange-500 text-orange-700 dark:text-orange-300' : ''}`}
    >
      <Globe className="h-3 w-3" />
      {config.countryName}
      {!config.shopEnabled && ' (Limited)'}
    </Badge>
  );
}
