"use client";

/**
 * Organization Selector Component
 * Allows users to select which organization they're currently viewing/managing
 * Persists selection via cookie for multi-tenant context management
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useApiQuery } from '@/hooks/useApiQuery';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Loader2, Building2 } from 'lucide-react';

// Cookie name - must match the server-side constant in lib/get-current-user.ts
const SELECTED_ORGANIZATION_COOKIE = 'selected_organization_id';

interface Organization {
  id: string;
  name: string;
  slug: string;
  image?: string | null;
}

interface OrganizationSelectorProps {
  onOrganizationChange?: (organizationId: string) => void;
  /**
   * If true, triggers a page reload when organization changes
   * Useful for Server Components that need fresh data
   */
  reloadOnChange?: boolean;
}

/**
 * Set a cookie with the selected organization ID
 * Uses path=/ to ensure cookie is available across all pages
 */
function setOrganizationCookie(organizationId: string) {
  // Set cookie to expire in 30 days
  const expires = new Date();
  expires.setDate(expires.getDate() + 30);
  document.cookie = `${SELECTED_ORGANIZATION_COOKIE}=${organizationId}; path=/; expires=${expires.toUTCString()}; SameSite=Lax`;
}

/**
 * Get the stored organization ID from cookie
 */
function getOrganizationCookie(): string | null {
  const cookies = document.cookie.split(';');
  for (const cookie of cookies) {
    const [name, value] = cookie.trim().split('=');
    if (name === SELECTED_ORGANIZATION_COOKIE) {
      return value;
    }
  }
  return null;
}

export function OrganizationSelector({ 
  onOrganizationChange,
  reloadOnChange = false
}: OrganizationSelectorProps) {
  const { data: session, status } = useSession();
  const [selectedOrganization, setSelectedOrganization] = useState<string>('');
  const [isMounted, setIsMounted] = useState(false);
  const onOrganizationChangeRef = useRef(onOrganizationChange);
  
  // Track hydration state to prevent mismatch
  useEffect(() => {
    setIsMounted(true);
  }, []);
  
  // Use custom API query hook
  const { data: orgsData, loading, error } = useApiQuery<{ data?: Organization[]; organizations?: Organization[] }>({
    url: '/api/organizations',
    enabled: status !== 'loading' && !!session?.user && isMounted,
    onSuccess: (result) => {
      const typedResult = result as { data?: Organization[]; organizations?: Organization[] };
      const orgList: Organization[] = typedResult.data || typedResult.organizations || [];
      
      // Check for previously selected organization in cookie
      const savedOrgId = getOrganizationCookie();
      const savedOrgValid = savedOrgId && orgList.some(o => o.id === savedOrgId);
      
      // Use saved organization if valid, otherwise default to first organization
      if (orgList.length > 0 && !selectedOrganization) {
        const orgIdToSelect = savedOrgValid ? savedOrgId : orgList[0].id;
        setSelectedOrganization(orgIdToSelect);
        setOrganizationCookie(orgIdToSelect);
        onOrganizationChangeRef.current?.(orgIdToSelect);
      }
    },
  });
  
  const organizations: Organization[] = orgsData?.data || orgsData?.organizations || [];
  
  // Update ref when callback changes
  useEffect(() => {
    onOrganizationChangeRef.current = onOrganizationChange;
  }, [onOrganizationChange]);

  // Handle organization selection change
  const handleOrganizationChange = useCallback((organizationId: string) => {
    setSelectedOrganization(organizationId);
    setOrganizationCookie(organizationId); // Persist to cookie
    onOrganizationChangeRef.current?.(organizationId);
    
    // Reload page if Server Components need fresh data with new org context
    if (reloadOnChange) {
      window.location.reload();
    }
  }, [reloadOnChange]);

  if (status === 'loading' || loading || !isMounted) {
    return (
      <div className="flex h-10 w-[200px] items-center justify-center rounded-md border bg-muted">
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-sm text-destructive">
        {typeof error === 'string' ? error : 'Failed to fetch organizations'}
      </div>
    );
  }

  if (organizations.length === 0) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Building2 className="h-4 w-4" />
        <span>No organizations. Create one to get started.</span>
      </div>
    );
  }

  return (
    <Select value={selectedOrganization} onValueChange={handleOrganizationChange}>
      <SelectTrigger className="w-[200px]">
        <SelectValue placeholder="Select organization">
          {selectedOrganization && (
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              <span className="truncate">
                {organizations.find(o => o.id === selectedOrganization)?.name}
              </span>
            </div>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {organizations.map((org) => (
          <SelectItem key={org.id} value={org.id}>
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              <div className="flex flex-col">
                <span className="font-medium">{org.name}</span>
                <span className="text-xs text-muted-foreground">/{org.slug}</span>
              </div>
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
