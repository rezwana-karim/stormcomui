/**
 * Facebook Connection Dialog Component
 * 
 * Multi-step dialog for connecting Facebook Shop integration.
 * Handles OAuth flow, prerequisites check, and connection setup.
 * 
 * @module components/integrations/facebook-connection-dialog
 */

'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, AlertCircle, Facebook } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';

interface FacebookConnectionDialogProps {
  onClose: () => void;
  onSuccess: () => void;
}

type Step = 'welcome' | 'oauth' | 'complete';

const REQUIRED_SCOPES = [
  'pages_show_list',
  'pages_read_engagement',
  'pages_manage_metadata',
  'pages_manage_posts',
  'pages_messaging',
  'instagram_basic',
  'instagram_manage_messages',
  'catalog_management',
  'business_management',
];

/**
 * Get the selected organization ID from cookie
 * Must match the constant in lib/get-current-user.ts
 */
function getOrganizationCookie(): string | null {
  const cookies = document.cookie.split(';');
  for (const cookie of cookies) {
    const [name, value] = cookie.trim().split('=');
    if (name === 'selected_organization_id') {
      return value;
    }
  }
  return null;
}

export function FacebookConnectionDialog({
  onClose,
  onSuccess: _onSuccess,
}: FacebookConnectionDialogProps) {
  const router = useRouter();
  const { data: _session } = useSession();
  const [currentStep, setCurrentStep] = useState<Step>('welcome');
  const [loading, setLoading] = useState(false);
  const [connectedPageName, _setConnectedPageName] = useState<string>('');
  const [organizationId, setOrganizationId] = useState<string | null>(null);

  // Get organizationId from cookie (set by OrganizationSelector) or fetch on mount
  useEffect(() => {
    async function fetchOrganizationId() {
      // First, check cookie (preferred - set by OrganizationSelector)
      const cookieOrgId = getOrganizationCookie();
      if (cookieOrgId) {
        setOrganizationId(cookieOrgId);
        return;
      }

      // Fallback: fetch from API if cookie not set
      try {
        const response = await fetch('/api/organizations');
        if (response.ok) {
          const data = await response.json();
          const orgs = data.organizations || data;
          if (orgs.length > 0) {
            setOrganizationId(orgs[0].id);
          }
        }
      } catch (error) {
        console.error('Failed to fetch organizationId:', error);
      }
    }
    fetchOrganizationId();
  }, []);

  const handleOAuthConnect = async () => {
    if (!organizationId) {
      toast.error('Organization context not found. Please refresh and try again.');
      return;
    }
    
    setLoading(true);
    try {
      // POST to initiate endpoint with organizationId
      const response = await fetch('/api/facebook/auth/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ organizationId }),
      });
      
      if (!response.ok) {
        const error = await response.json();
        toast.error(error.error || 'Failed to start OAuth flow');
        setLoading(false);
        return;
      }
      
      const data = await response.json();
      // Redirect to Facebook OAuth URL
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (error) {
      console.error('OAuth initiate error:', error);
      toast.error('Failed to connect to Facebook');
      setLoading(false);
    }
  };

  const handleGoToSettings = () => {
    onClose();
    router.push('/dashboard/integrations/facebook');
  };

  const renderWelcomeStep = () => (
    <>
      <DialogHeader>
        <div className="flex items-center gap-2">
          <div className="text-3xl">📘</div>
          <DialogTitle>Connect Facebook Shop</DialogTitle>
        </div>
        <DialogDescription>
          Sell your products on Facebook and Instagram to reach millions of customers
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4 py-4">
        <div>
          <h4 className="font-medium mb-2">Prerequisites</h4>
          <div className="space-y-2">
            <div className="flex items-start gap-2">
              <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 shrink-0" />
              <div className="text-sm text-muted-foreground">
                A Facebook Business Page (required)
              </div>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 shrink-0" />
              <div className="text-sm text-muted-foreground">
                Admin access to your Facebook Business Page
              </div>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 shrink-0" />
              <div className="text-sm text-muted-foreground">
                Verified business (recommended for full features)
              </div>
            </div>
          </div>
        </div>

        <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
            <div className="text-sm text-blue-900 dark:text-blue-100">
              <p className="font-medium mb-1">What you&apos;ll be able to do:</p>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li>Sync products to Facebook Shop automatically</li>
                <li>Receive orders from Facebook and Instagram</li>
                <li>Respond to customer messages</li>
                <li>Track performance with analytics</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="button" onClick={() => setCurrentStep('oauth')}>
          Get Started
        </Button>
      </DialogFooter>
    </>
  );

  const renderOAuthStep = () => (
    <>
      <DialogHeader>
        <DialogTitle>Connect Your Facebook Page</DialogTitle>
        <DialogDescription>
          Click the button below to authorize StormCom to access your Facebook Business Page
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4 py-4">
        <div className="bg-muted rounded-lg p-4">
          <h4 className="font-medium mb-2">Required Permissions</h4>
          <p className="text-sm text-muted-foreground mb-3">
            We&apos;ll request these permissions to manage your Facebook Shop:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {REQUIRED_SCOPES.map((scope) => (
              <Badge key={scope} variant="secondary" className="justify-start">
                {scope.replace(/_/g, ' ')}
              </Badge>
            ))}
          </div>
        </div>

        <div className="bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
            <div className="text-sm text-amber-900 dark:text-amber-100">
              <p className="font-medium mb-1">Important:</p>
              <p>
                You&apos;ll be redirected to Facebook. Make sure to grant all requested permissions 
                for the integration to work properly.
              </p>
            </div>
          </div>
        </div>
      </div>

      <DialogFooter>
        <Button 
          type="button" 
          variant="outline" 
          onClick={() => setCurrentStep('welcome')}
          disabled={loading}
        >
          Back
        </Button>
        <Button 
          type="button" 
          onClick={handleOAuthConnect}
          disabled={loading}
          className="gap-2"
        >
          <Facebook className="h-4 w-4" />
          {loading ? 'Connecting...' : 'Connect Facebook Page'}
        </Button>
      </DialogFooter>
    </>
  );

  const renderCompleteStep = () => (
    <>
      <DialogHeader>
        <div className="flex flex-col items-center text-center gap-2">
          <div className="h-12 w-12 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
            <CheckCircle className="h-6 w-6 text-green-600 dark:text-green-400" />
          </div>
          <DialogTitle>Facebook Shop Connected!</DialogTitle>
          <DialogDescription>
            Your Facebook Business Page has been successfully connected
          </DialogDescription>
        </div>
      </DialogHeader>

      <div className="space-y-4 py-4">
        {connectedPageName && (
          <div className="bg-muted rounded-lg p-4 text-center">
            <p className="text-sm text-muted-foreground mb-1">Connected Page</p>
            <p className="font-medium text-lg">{connectedPageName}</p>
          </div>
        )}

        <div className="space-y-2">
          <h4 className="font-medium">Next Steps:</h4>
          <div className="space-y-2">
            <div className="flex items-start gap-2">
              <CheckCircle className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
              <div className="text-sm text-muted-foreground">
                Sync your products to Facebook Shop
              </div>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
              <div className="text-sm text-muted-foreground">
                Configure your shop settings and preferences
              </div>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
              <div className="text-sm text-muted-foreground">
                Start receiving orders from Facebook and Instagram
              </div>
            </div>
          </div>
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Close
        </Button>
        <Button type="button" onClick={handleGoToSettings}>
          Go to Settings
        </Button>
      </DialogFooter>
    </>
  );

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[550px]">
        {currentStep === 'welcome' && renderWelcomeStep()}
        {currentStep === 'oauth' && renderOAuthStep()}
        {currentStep === 'complete' && renderCompleteStep()}
      </DialogContent>
    </Dialog>
  );
}
