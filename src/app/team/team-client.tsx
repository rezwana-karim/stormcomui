"use client";

/**
 * Team Page Client Component
 * Provides tabbed interface for organization members and store staff
 */

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Building2, Store, Users, UserPlus } from "lucide-react";
import {
  OrganizationMembersTable,
  InviteMemberDialog,
} from "@/components/organization";
import { StaffManagement } from "@/components/staff/staff-management";
import { CanAccess } from "@/components/can-access";

interface TeamPageClientProps {
  organizationSlug?: string;
  organizationName?: string;
  userRole?: 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER';
  storeId?: string;
  defaultTab?: string;
}

export function TeamPageClient({
  organizationSlug,
  organizationName,
  userRole,
  storeId,
  defaultTab = 'organization',
}: TeamPageClientProps) {
  const router = useRouter();
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const canInviteMembers = userRole === 'OWNER' || userRole === 'ADMIN';

  const handleMemberChange = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
  }, []);

  const handleTabChange = (value: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', value);
    router.push(url.pathname + url.search);
  };

  if (!organizationSlug) {
    return (
      <div className="text-center py-12">
        <Building2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
        <h2 className="text-xl font-semibold mb-2">No Organization Selected</h2>
        <p className="text-muted-foreground mb-4">
          Please select an organization from the sidebar to manage team members.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Team Management</h1>
          <p className="text-muted-foreground mt-1">
            Manage organization members and store staff
          </p>
        </div>
        {canInviteMembers && (
          <Button onClick={() => setInviteDialogOpen(true)}>
            <UserPlus className="mr-2 h-4 w-4" />
            Invite Member
          </Button>
        )}
      </div>

      {/* Tabs */}
      <Tabs defaultValue={defaultTab} onValueChange={handleTabChange} className="space-y-6">
        <TabsList>
          <TabsTrigger value="organization" className="flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            Organization Members
          </TabsTrigger>
          <TabsTrigger value="staff" className="flex items-center gap-2">
            <Store className="h-4 w-4" />
            Store Staff
          </TabsTrigger>
        </TabsList>

        {/* Organization Members Tab */}
        <TabsContent value="organization">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                {organizationName} Members
              </CardTitle>
              <CardDescription>
                Members have access to organization-level resources and can be assigned to stores
              </CardDescription>
            </CardHeader>
            <CardContent>
              <OrganizationMembersTable
                key={refreshKey}
                organizationSlug={organizationSlug}
                userRole={userRole}
                onMemberRemoved={handleMemberChange}
                onRoleChanged={handleMemberChange}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Store Staff Tab */}
        <TabsContent value="staff">
          <CanAccess
            permission="staff:read"
            fallback={
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  You don&apos;t have permission to view store staff
                </CardContent>
              </Card>
            }
          >
            {storeId ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Store className="h-5 w-5" />
                    Store Staff
                  </CardTitle>
                  <CardDescription>
                    Staff members with specific store-level roles and permissions
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <StaffManagement storeId={storeId} />
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  <Store className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No store found for this organization.</p>
                  <p className="text-sm mt-2">Create a store to manage store staff.</p>
                </CardContent>
              </Card>
            )}
          </CanAccess>
        </TabsContent>
      </Tabs>

      {/* Invite Dialog */}
      <InviteMemberDialog
        organizationSlug={organizationSlug}
        open={inviteDialogOpen}
        onOpenChange={setInviteDialogOpen}
        onSuccess={handleMemberChange}
        userRole={userRole}
      />
    </div>
  );
}
