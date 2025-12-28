"use client";

/**
 * Organization Members Table Component
 * Displays organization members with role management capabilities
 */

import { useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  MoreHorizontal, 
  ShieldCheck, 
  User, 
  Eye, 
  Crown,
  UserMinus,
  ArrowRightLeft,
} from "lucide-react";
import { useApiQuery, useApiMutation } from "@/hooks/useApiQuery";

interface Member {
  id: string;
  role: 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER';
  createdAt: string;
  user: {
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
  };
}

interface MembersResponse {
  members: Member[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

interface OrganizationMembersTableProps {
  organizationSlug: string;
  userRole?: 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER';
  onMemberRemoved?: () => void;
  onRoleChanged?: () => void;
}

const roleIcons = {
  OWNER: Crown,
  ADMIN: ShieldCheck,
  MEMBER: User,
  VIEWER: Eye,
};

const roleColors: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  OWNER: "default",
  ADMIN: "secondary",
  MEMBER: "outline",
  VIEWER: "outline",
};

export function OrganizationMembersTable({
  organizationSlug,
  userRole,
  onMemberRemoved,
  onRoleChanged,
}: OrganizationMembersTableProps) {
  const { data: session } = useSession();
  const [removingMemberId, setRemovingMemberId] = useState<string | null>(null);
  const [transferringToMemberId, setTransferringToMemberId] = useState<string | null>(null);

  // Fetch members
  const { data, loading, error, refetch } = useApiQuery<MembersResponse>({
    url: `/api/organizations/${organizationSlug}/members`,
    enabled: !!organizationSlug,
  });

  // Update role mutation
  const updateRoleMutation = useApiMutation<Member, { role: string }>({
    method: 'PATCH',
    onSuccess: () => {
      toast.success('Member role updated');
      refetch();
      onRoleChanged?.();
    },
    onError: (error) => {
      toast.error(error || 'Failed to update role');
    },
  });

  // Remove member mutation
  const removeMemberMutation = useApiMutation<{ success: boolean }, undefined>({
    method: 'DELETE',
    onSuccess: () => {
      toast.success('Member removed');
      refetch();
      onMemberRemoved?.();
      setRemovingMemberId(null);
    },
    onError: (error) => {
      toast.error(error || 'Failed to remove member');
      setRemovingMemberId(null);
    },
  });

  // Transfer ownership mutation
  const transferOwnershipMutation = useApiMutation<{ success: boolean }, { newOwnerId: string }>({
    method: 'POST',
    onSuccess: () => {
      toast.success('Ownership transferred');
      refetch();
      setTransferringToMemberId(null);
    },
    onError: (error) => {
      toast.error(error || 'Failed to transfer ownership');
      setTransferringToMemberId(null);
    },
  });

  const handleRoleChange = useCallback((memberId: string, newRole: string) => {
    updateRoleMutation.mutate(
      `/api/organizations/${organizationSlug}/members/${memberId}`,
      { role: newRole }
    );
  }, [organizationSlug, updateRoleMutation]);

  const handleRemoveMember = useCallback(() => {
    if (!removingMemberId) return;
    removeMemberMutation.mutate(
      `/api/organizations/${organizationSlug}/members/${removingMemberId}`,
      undefined
    );
  }, [organizationSlug, removingMemberId, removeMemberMutation]);

  const handleTransferOwnership = useCallback(() => {
    if (!transferringToMemberId) return;
    const member = data?.members.find(m => m.id === transferringToMemberId);
    if (!member) return;
    
    transferOwnershipMutation.mutate(
      `/api/organizations/${organizationSlug}/transfer-ownership`,
      { newOwnerId: member.user.id }
    );
  }, [organizationSlug, transferringToMemberId, data?.members, transferOwnershipMutation]);

  const canManageMembers = userRole === 'OWNER' || userRole === 'ADMIN';
  const canTransferOwnership = userRole === 'OWNER';

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="flex items-center space-x-4">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-[200px]" />
              <Skeleton className="h-3 w-[150px]" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        Failed to load members. Please try again.
      </div>
    );
  }

  const members = data?.members || [];

  if (members.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No members found.
      </div>
    );
  }

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Member</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Joined</TableHead>
            {canManageMembers && <TableHead className="w-[50px]" />}
          </TableRow>
        </TableHeader>
        <TableBody>
          {members.map((member) => {
            const RoleIcon = roleIcons[member.role];
            const isCurrentUser = member.user.id === session?.user?.id;
            const canEditThisMember = canManageMembers && 
              member.role !== 'OWNER' && 
              !isCurrentUser;

            return (
              <TableRow key={member.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={member.user.image || undefined} />
                      <AvatarFallback>
                        {member.user.name?.[0]?.toUpperCase() || 
                         member.user.email?.[0]?.toUpperCase() || '?'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col">
                      <span className="font-medium">
                        {member.user.name || 'Unnamed User'}
                        {isCurrentUser && (
                          <span className="text-xs text-muted-foreground ml-2">(you)</span>
                        )}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {member.user.email}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge 
                    variant={roleColors[member.role]} 
                    className="flex items-center gap-1 w-fit"
                  >
                    <RoleIcon className="h-3 w-3" />
                    {member.role}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {new Date(member.createdAt).toLocaleDateString()}
                </TableCell>
                {canManageMembers && (
                  <TableCell>
                    {canEditThisMember ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Actions</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Change Role</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          {userRole === 'OWNER' && member.role !== 'ADMIN' && (
                            <DropdownMenuItem 
                              onClick={() => handleRoleChange(member.id, 'ADMIN')}
                            >
                              <ShieldCheck className="mr-2 h-4 w-4" />
                              Make Admin
                            </DropdownMenuItem>
                          )}
                          {member.role !== 'MEMBER' && (
                            <DropdownMenuItem 
                              onClick={() => handleRoleChange(member.id, 'MEMBER')}
                            >
                              <User className="mr-2 h-4 w-4" />
                              Make Member
                            </DropdownMenuItem>
                          )}
                          {member.role !== 'VIEWER' && (
                            <DropdownMenuItem 
                              onClick={() => handleRoleChange(member.id, 'VIEWER')}
                            >
                              <Eye className="mr-2 h-4 w-4" />
                              Make Viewer
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          {canTransferOwnership && (
                            <DropdownMenuItem 
                              onClick={() => setTransferringToMemberId(member.id)}
                            >
                              <ArrowRightLeft className="mr-2 h-4 w-4" />
                              Transfer Ownership
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem 
                            className="text-destructive"
                            onClick={() => setRemovingMemberId(member.id)}
                          >
                            <UserMinus className="mr-2 h-4 w-4" />
                            Remove Member
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        {isCurrentUser ? '' : 'Owner'}
                      </span>
                    )}
                  </TableCell>
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      {/* Remove Member Dialog */}
      <AlertDialog 
        open={!!removingMemberId} 
        onOpenChange={(open) => !open && setRemovingMemberId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Member</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove this member from the organization? 
              They will lose access to all organization resources.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleRemoveMember}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remove Member
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Transfer Ownership Dialog */}
      <AlertDialog 
        open={!!transferringToMemberId} 
        onOpenChange={(open) => !open && setTransferringToMemberId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Transfer Ownership</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to transfer ownership of this organization? 
              You will be demoted to Admin and the selected member will become the new Owner.
              This action cannot be undone by you.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleTransferOwnership}>
              Transfer Ownership
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
