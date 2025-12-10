/**
 * Admin Organizations Page
 * 
 * Lists all organizations with management options.
 */

import { Suspense } from "react";
import Link from "next/link";
import prisma from "@/lib/prisma";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Building2, Users, Store, Plus } from "lucide-react";
import { format } from "date-fns";

async function getOrganizations() {
  return prisma.organization.findMany({
    include: {
      stores: {
        select: {
          id: true,
          name: true,
          slug: true,
          subscriptionStatus: true,
        },
      },
      memberships: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      },
      _count: {
        select: {
          memberships: true,
          stores: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

function OrganizationSkeleton() {
  return (
    <Card>
      <CardHeader className="pb-2">
        <Skeleton className="h-5 w-[200px]" />
        <Skeleton className="h-4 w-[150px]" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-20 w-full" />
      </CardContent>
    </Card>
  );
}

async function OrganizationsContent() {
  const organizations = await getOrganizations();

  if (organizations.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <Building2 className="h-16 w-16 text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold">No Organizations Yet</h3>
        <p className="text-muted-foreground mb-4">
          Create your first organization to get started
        </p>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Create Organization
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {organizations.map((org) => {
        const owner = org.memberships.find((m) => m.role === 'OWNER')?.user;
        const store = org.stores?.[0]; // Get first store (multi-store support)
        
        return (
          <Card key={org.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <CardTitle className="text-lg truncate">{org.name}</CardTitle>
                  <CardDescription className="truncate">/{org.slug}</CardDescription>
                </div>
                <Badge variant={store ? 'default' : 'secondary'}>
                  {org._count.stores > 0 ? `${org._count.stores} Store${org._count.stores > 1 ? 's' : ''}` : 'No Store'}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {owner && (
                <div className="text-sm">
                  <span className="text-muted-foreground">Owner:</span>{" "}
                  <span className="font-medium">{owner.name || owner.email}</span>
                </div>
              )}
              
              <div className="grid grid-cols-2 gap-2">
                <div className="p-3 rounded-lg bg-muted/50">
                  <div className="flex items-center gap-2 mb-1">
                    <Store className="h-4 w-4 text-muted-foreground" />
                    <p className="text-xs text-muted-foreground">Stores</p>
                  </div>
                  <p className="text-2xl font-semibold">{org._count.stores}</p>
                </div>
                <div className="p-3 rounded-lg bg-muted/50">
                  <div className="flex items-center gap-2 mb-1">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <p className="text-xs text-muted-foreground">Members</p>
                  </div>
                  <p className="text-2xl font-semibold">{org._count.memberships}</p>
                </div>
              </div>

              {store && (
                <div>
                  <p className="text-xs text-muted-foreground mb-2">Primary Store:</p>
                  <Link 
                    href={`/admin/stores/${store.id}`}
                    className="block text-sm hover:underline truncate"
                  >
                    {store.name}
                  </Link>
                </div>
              )}

              <div className="text-xs text-muted-foreground pt-2 border-t">
                Created {format(new Date(org.createdAt), 'MMM d, yyyy')}
              </div>

              <div className="flex items-center gap-2 pt-2">
                <Link href={`/admin/organizations/${org.id}`} className="flex-1">
                  <Button variant="outline" size="sm" className="w-full">
                    View Details
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

export default async function AdminOrganizationsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Organizations</h1>
          <p className="text-muted-foreground">
            Manage all organizations on the platform
          </p>
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Create Organization
        </Button>
      </div>

      <Suspense fallback={
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => <OrganizationSkeleton key={i} />)}
        </div>
      }>
        <OrganizationsContent />
      </Suspense>
    </div>
  );
}
