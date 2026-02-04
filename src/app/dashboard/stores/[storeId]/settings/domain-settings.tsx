'use client';

/**
 * Domain Settings Component
 * 
 * Client component for managing store domain settings.
 * Displays subdomain information and handles custom domain configuration.
 */

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  IconWorld, 
  IconLink, 
  IconCopy, 
  IconCheck, 
  IconExternalLink,
  IconTrash,
  IconLoader2,
  IconInfoCircle,
  IconAlertCircle,
  IconCircleCheck,
} from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';

interface DomainSettingsProps {
  storeId: string;
  storeName: string;
  storeSlug: string;
  subdomain: string | null;
  customDomain: string | null;
  platformDomain: string;
}

interface DnsRecord {
  type: string;
  name: string;
  value: string;
  description?: string;
}

interface DnsInstructions {
  aRecord?: DnsRecord;
  cnameRecord?: DnsRecord;
  txtVerification?: {
    type: string;
    domain: string;
    value: string;
    reason: string;
  };
}

export function DomainSettings({
  storeId,
  storeName: _storeName,
  storeSlug: _storeSlug,
  subdomain,
  customDomain: initialCustomDomain,
  platformDomain,
}: DomainSettingsProps) {
  const router = useRouter();
  const [customDomain, setCustomDomain] = useState(initialCustomDomain || '');
  const [newDomain, setNewDomain] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [_dnsInstructions, setDnsInstructions] = useState<DnsInstructions | null>(null);
  const [verificationStatus, setVerificationStatus] = useState<{
    verified: boolean;
    message?: string;
  } | null>(null);

  const subdomainUrl = subdomain 
    ? `https://${subdomain}.${platformDomain}` 
    : null;
  const customDomainUrl = customDomain 
    ? `https://${customDomain}` 
    : null;

  const copyToClipboard = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
      toast.success('Copied to clipboard');
    } catch (_err) {
      toast.error('Failed to copy');
    }
  };

  const handleAddCustomDomain = async () => {
    if (!newDomain.trim()) {
      toast.error('Please enter a domain');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`/api/stores/${storeId}/domain`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customDomain: newDomain.trim().toLowerCase() }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to add domain');
      }

      setCustomDomain(result.data.customDomain);
      setDnsInstructions(result.data.dnsInstructions);
      setNewDomain('');
      toast.success('Custom domain added! Configure DNS records below.');
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to add domain');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyDomain = async () => {
    setIsVerifying(true);
    try {
      const response = await fetch(`/api/stores/${storeId}/domain/verify`, {
        method: 'POST',
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Verification failed');
      }

      setVerificationStatus({
        verified: result.data.verified,
        message: result.data.message,
      });

      if (result.data.verified) {
        toast.success('Domain verified successfully!');
      } else {
        toast.info(result.data.message || 'Domain not yet verified');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleDeleteDomain = async () => {
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/stores/${storeId}/domain`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || 'Failed to remove domain');
      }

      setCustomDomain('');
      setDnsInstructions(null);
      setVerificationStatus(null);
      setShowDeleteDialog(false);
      toast.success('Custom domain removed');
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to remove domain');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Subdomain Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <IconWorld className="h-5 w-5" />
            Subdomain
          </CardTitle>
          <CardDescription>
            Your store is accessible via a subdomain on {platformDomain}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {subdomain ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="flex-1 bg-muted rounded-md px-3 py-2 text-sm font-mono">
                  {subdomainUrl}
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => copyToClipboard(subdomainUrl!, 'subdomain')}
                >
                  {copiedField === 'subdomain' ? (
                    <IconCheck className="h-4 w-4 text-green-600" />
                  ) : (
                    <IconCopy className="h-4 w-4" />
                  )}
                </Button>
                <Button variant="outline" size="icon" asChild>
                  <a href={subdomainUrl!} target="_blank" rel="noopener noreferrer">
                    <IconExternalLink className="h-4 w-4" />
                  </a>
                </Button>
              </div>
              
              <Alert>
                <IconInfoCircle className="h-4 w-4" />
                <AlertTitle>Subdomain Details</AlertTitle>
                <AlertDescription>
                  <ul className="mt-2 space-y-1 text-sm">
                    <li>
                      <strong>Subdomain:</strong> {subdomain}
                    </li>
                    <li>
                      <strong>Platform Domain:</strong> {platformDomain}
                    </li>
                    <li>
                      <strong>Full URL:</strong> {subdomainUrl}
                    </li>
                  </ul>
                </AlertDescription>
              </Alert>
            </div>
          ) : (
            <Alert variant="destructive">
              <IconAlertCircle className="h-4 w-4" />
              <AlertTitle>No Subdomain Configured</AlertTitle>
              <AlertDescription>
                Your store doesn&apos;t have a subdomain. Please contact support to set this up.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Custom Domain Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <IconLink className="h-5 w-5" />
            Custom Domain
          </CardTitle>
          <CardDescription>
            Use your own domain for your store (e.g., mystore.com)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {customDomain ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="flex-1 bg-muted rounded-md px-3 py-2 text-sm font-mono">
                  {customDomainUrl}
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => copyToClipboard(customDomainUrl!, 'customDomain')}
                >
                  {copiedField === 'customDomain' ? (
                    <IconCheck className="h-4 w-4 text-green-600" />
                  ) : (
                    <IconCopy className="h-4 w-4" />
                  )}
                </Button>
                <Button variant="outline" size="icon" asChild>
                  <a href={customDomainUrl!} target="_blank" rel="noopener noreferrer">
                    <IconExternalLink className="h-4 w-4" />
                  </a>
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setShowDeleteDialog(true)}
                  className="text-destructive hover:text-destructive"
                >
                  <IconTrash className="h-4 w-4" />
                </Button>
              </div>

              {/* Verification Status */}
              {verificationStatus && (
                <Alert variant={verificationStatus.verified ? 'default' : 'destructive'}>
                  {verificationStatus.verified ? (
                    <IconCircleCheck className="h-4 w-4 text-green-600" />
                  ) : (
                    <IconAlertCircle className="h-4 w-4" />
                  )}
                  <AlertTitle>
                    {verificationStatus.verified ? 'Domain Verified' : 'Verification Pending'}
                  </AlertTitle>
                  <AlertDescription>{verificationStatus.message}</AlertDescription>
                </Alert>
              )}

              {/* DNS Instructions */}
              <Alert>
                <IconInfoCircle className="h-4 w-4" />
                <AlertTitle>DNS Configuration Required</AlertTitle>
                <AlertDescription className="mt-2">
                  <p className="mb-3">
                    Add the following DNS records at your domain registrar:
                  </p>
                  <div className="space-y-3">
                    <div className="bg-background rounded border p-3">
                      <p className="font-semibold text-sm mb-1">A Record (for root domain)</p>
                      <div className="grid grid-cols-3 gap-2 text-sm font-mono">
                        <span>Type: <strong>A</strong></span>
                        <span>Name: <strong>@</strong></span>
                        <span>Value: <strong>76.76.21.21</strong></span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="mt-1"
                        onClick={() => copyToClipboard('76.76.21.21', 'aRecord')}
                      >
                        {copiedField === 'aRecord' ? (
                          <IconCheck className="h-3 w-3 mr-1" />
                        ) : (
                          <IconCopy className="h-3 w-3 mr-1" />
                        )}
                        Copy IP
                      </Button>
                    </div>
                    
                    <div className="bg-background rounded border p-3">
                      <p className="font-semibold text-sm mb-1">CNAME Record (for www)</p>
                      <div className="grid grid-cols-3 gap-2 text-sm font-mono">
                        <span>Type: <strong>CNAME</strong></span>
                        <span>Name: <strong>www</strong></span>
                        <span>Value: <strong>cname.vercel-dns.com</strong></span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="mt-1"
                        onClick={() => copyToClipboard('cname.vercel-dns.com', 'cnameRecord')}
                      >
                        {copiedField === 'cnameRecord' ? (
                          <IconCheck className="h-3 w-3 mr-1" />
                        ) : (
                          <IconCopy className="h-3 w-3 mr-1" />
                        )}
                        Copy Value
                      </Button>
                    </div>
                  </div>
                  
                  <p className="mt-3 text-sm text-muted-foreground">
                    DNS changes can take up to 48 hours to propagate worldwide.
                  </p>
                </AlertDescription>
              </Alert>

              <Button onClick={handleVerifyDomain} disabled={isVerifying}>
                {isVerifying && <IconLoader2 className="h-4 w-4 mr-2 animate-spin" />}
                Verify Domain
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="newDomain">Domain Name</Label>
                <div className="flex gap-2">
                  <Input
                    id="newDomain"
                    placeholder="mystore.com"
                    value={newDomain}
                    onChange={(e) => setNewDomain(e.target.value)}
                  />
                  <Button onClick={handleAddCustomDomain} disabled={isLoading}>
                    {isLoading && <IconLoader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Add Domain
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground">
                  Enter your domain without http:// or https://
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove Custom Domain</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove {customDomain}? Your store will only be accessible 
              via the subdomain after this action.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleDeleteDomain}
              disabled={isDeleting}
            >
              {isDeleting && <IconLoader2 className="h-4 w-4 mr-2 animate-spin" />}
              Remove Domain
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
