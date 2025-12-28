"use client";

/**
 * Organization Settings Client Component
 * Client-side wrapper for organization settings page
 */

import { useState, useCallback } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Building2, Users, UserPlus, Settings } from "lucide-react";
import {
  OrganizationMembersTable,
  InviteMemberDialog,
  OrganizationSettingsForm,
} from "@/components/organization";

interface OrganizationSettingsClientProps {
  organizationSlug: string;
  organizationName: string;
  userRole: 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER';
}

export function OrganizationSettingsClient({
  organizationSlug,
  organizationName,
  userRole,
}: OrganizationSettingsClientProps) {
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const canInviteMembers = userRole === 'OWNER' || userRole === 'ADMIN';

  const handleMemberChange = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Building2 className="h-8 w-8" />
            {organizationName}
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage organization settings and team members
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
      <Tabs defaultValue="members" className="space-y-6">
        <TabsList>
          <TabsTrigger value="members" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Members
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Settings
          </TabsTrigger>
        </TabsList>

        {/* Members Tab */}
        <TabsContent value="members">
          <Card>
            <CardHeader>
              <CardTitle>Team Members</CardTitle>
              <CardDescription>
                Manage who has access to this organization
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

        {/* Settings Tab */}
        <TabsContent value="settings">
          <OrganizationSettingsForm organizationSlug={organizationSlug} />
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
