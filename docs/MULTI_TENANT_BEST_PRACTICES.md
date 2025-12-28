# Multi-Tenant Organization & Store Implementation Best Practices

## Comprehensive Guide for SaaS E-Commerce Platform

**Date**: December 27, 2025  
**Target Stack**: Next.js 16 App Router, Prisma ORM, PostgreSQL, NextAuth.js, shadcn/ui

---

## Table of Contents

1. [Multi-Tenant Architecture Patterns](#1-multi-tenant-architecture-patterns)
2. [Organization and Store Hierarchy](#2-organization-and-store-hierarchy)
3. [Role-Based Access Control (RBAC)](#3-role-based-access-control-rbac)
4. [UI/UX Best Practices](#4-uiux-best-practices)
5. [Next.js 16 Specific Patterns](#5-nextjs-16-specific-patterns)
6. [Security Considerations](#6-security-considerations)
7. [Scalability Patterns](#7-scalability-patterns)
8. [Implementation Recommendations for StormCom](#8-implementation-recommendations-for-stormcom)

---

## 1. Multi-Tenant Architecture Patterns

### 1.1 Database Isolation Strategies

There are three primary data partitioning models for multi-tenant systems:

| Model | Description | Pros | Cons | Best For |
|-------|-------------|------|------|----------|
| **Pool (Shared Schema)** | Single database, single schema, tenant ID per row | Lowest cost, simplest maintenance | Requires careful isolation | SMB SaaS, cost-sensitive |
| **Bridge (Schema per Tenant)** | Single database, separate schema per tenant | Good isolation, shared resources | Complex migrations | Mid-market SaaS |
| **Silo (Database per Tenant)** | Dedicated database per tenant | Maximum isolation | Highest cost, complex management | Enterprise, compliance-heavy |

#### Recommendation for StormCom: **Pool Model with Row-Level Security (RLS)**

Your current implementation uses the Pool model correctly with `storeId` and `organizationId` foreign keys. To enhance security, implement PostgreSQL RLS:

```sql
-- Enable RLS on tenant-specific tables
ALTER TABLE "Product" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Order" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Customer" ENABLE ROW LEVEL SECURITY;

-- Create isolation policy
CREATE POLICY tenant_isolation_policy ON "Product"
FOR ALL
USING ("storeId" = current_setting('app.store_id')::text)
WITH CHECK ("storeId" = current_setting('app.store_id')::text);
```

#### Prisma Integration Pattern for RLS

```typescript
// src/lib/prisma-tenant.ts
import { PrismaClient } from '@prisma/client';
import prisma from '@/lib/prisma';

/**
 * Create a tenant-scoped Prisma client that sets session variables for RLS
 */
export async function withTenantContext<T>(
  storeId: string,
  operation: (client: PrismaClient) => Promise<T>
): Promise<T> {
  // Set the tenant context before running queries
  await prisma.$executeRaw`SELECT set_config('app.store_id', ${storeId}, true)`;
  
  try {
    return await operation(prisma);
  } finally {
    // Reset context after operation
    await prisma.$executeRaw`SELECT set_config('app.store_id', '', true)`;
  }
}

// Usage in API routes
export async function getProducts(storeId: string) {
  return withTenantContext(storeId, async (client) => {
    return client.product.findMany(); // RLS automatically filters by storeId
  });
}
```

### 1.2 Tenant Identification Methods

| Method | URL Pattern | Pros | Cons | StormCom Status |
|--------|-------------|------|------|-----------------|
| **Subdomain** | `vendor1.stormcom.app` | Clean separation, SEO friendly | DNS/SSL complexity | ✅ Implemented |
| **Custom Domain** | `vendor.com` (CNAME) | White-label branding | SSL management | ✅ Implemented |
| **Path-based** | `stormcom.app/vendor1` | Simple setup | Less separation | Not used |
| **Token-based** | JWT/Cookie with org ID | Works everywhere | Requires auth | ✅ Implemented |

Your current implementation in `subdomain.ts` handles subdomain and custom domain extraction correctly.

### 1.3 Enhanced Tenant Resolution Pattern

```typescript
// src/lib/tenant-context.ts
import { cookies } from 'next/headers';
import { cache } from 'react';
import prisma from '@/lib/prisma';

interface TenantContext {
  organizationId: string;
  storeId: string | null;
  subdomain: string | null;
}

/**
 * Cache tenant context per request to avoid repeated lookups
 */
export const getTenantContext = cache(async (): Promise<TenantContext | null> => {
  const cookieStore = await cookies();
  
  // Priority: Cookie > Header > Session
  const selectedOrgId = cookieStore.get('selected_organization_id')?.value;
  const selectedStoreId = cookieStore.get('selected_store_id')?.value;
  
  if (!selectedOrgId) {
    return null;
  }
  
  // Validate org exists and user has access (done in getServerSession)
  return {
    organizationId: selectedOrgId,
    storeId: selectedStoreId ?? null,
    subdomain: null, // Populated by proxy if applicable
  };
});

/**
 * Higher-order function for tenant-scoped data fetching
 */
export function withTenantScope<T>(
  fetcher: (storeId: string) => Promise<T>
) {
  return async (): Promise<T | null> => {
    const context = await getTenantContext();
    if (!context?.storeId) {
      throw new Error('No store context available');
    }
    return fetcher(context.storeId);
  };
}
```

---

## 2. Organization and Store Hierarchy

### 2.1 Recommended Hierarchy Model

```
Platform (StormCom)
    └── Organization (Tenant)
            ├── Memberships (User ↔ Organization with Role)
            ├── Store(s)
            │       ├── StoreStaff (User ↔ Store with Role)
            │       ├── Products, Orders, Customers
            │       └── CustomRoles (Store-specific permissions)
            ├── Projects (Optional team collaboration)
            └── Billing/Subscriptions
```

Your current schema implements this hierarchy correctly. Key relationships:

```prisma
// Current schema - well designed ✅
Organization {
  memberships Membership[]  // Org-level access
  store       Store?        // 1:1 relationship
  projects    Project[]     // Team collaboration
}

Store {
  organization Organization @relation(1:1)
  staff        StoreStaff[]  // Store-level access
  customRoles  CustomRole[]  // Granular permissions
}
```

### 2.2 Enhanced Membership Model

Consider adding scoped permissions and invitation tracking:

```prisma
model Membership {
  id             String   @id @default(cuid())
  userId         String
  organizationId String
  role           Role     @default(MEMBER)
  
  // Enhanced fields
  permissions    String?  // JSON override permissions (null = use role defaults)
  isDefault      Boolean  @default(false)  // Default org for user
  
  // Invitation tracking
  invitedBy      String?
  invitedAt      DateTime?
  acceptedAt     DateTime?
  expiresAt      DateTime?  // Invitation expiration
  inviteToken    String?    @unique  // Secure invite token
  
  // Status
  status         MembershipStatus @default(ACTIVE)
  
  user           User         @relation(...)
  organization   Organization @relation(...)
  
  @@unique([userId, organizationId])
  @@index([inviteToken])
  @@index([organizationId, status])
}

enum MembershipStatus {
  PENDING_INVITE
  ACTIVE
  SUSPENDED
  REMOVED
}
```

### 2.3 Store Staff Assignment Pattern

Your current `StoreStaff` model is well-designed with both predefined and custom roles:

```prisma
model StoreStaff {
  role         Role?       // Predefined role
  customRoleId String?     // OR custom role
  
  // Validation: exactly one must be set
  // Add constraint at application level
}
```

Add validation in service layer:

```typescript
// src/lib/services/store-staff.service.ts
export class StoreStaffService {
  async assignStaff(input: AssignStaffInput) {
    // Validate mutual exclusivity
    if (input.role && input.customRoleId) {
      throw new Error('Cannot assign both predefined role and custom role');
    }
    if (!input.role && !input.customRoleId) {
      throw new Error('Must assign either predefined role or custom role');
    }
    
    // Check for existing assignment
    const existing = await prisma.storeStaff.findUnique({
      where: {
        userId_storeId: { userId: input.userId, storeId: input.storeId }
      }
    });
    
    if (existing) {
      throw new Error('User is already staff member of this store');
    }
    
    return prisma.storeStaff.create({
      data: input
    });
  }
}
```

---

## 3. Role-Based Access Control (RBAC)

### 3.1 RBAC Models Comparison

| Model | Description | StormCom Fit |
|-------|-------------|--------------|
| **Core RBAC** | Simple role-to-permission mapping | ✅ Current implementation |
| **Hierarchical RBAC** | Roles inherit from parent roles | Recommended enhancement |
| **Constrained RBAC** | Separation of Duties (SoD) enforcement | For compliance features |

### 3.2 Enhanced Permission System

Your current `permissions.ts` is well-structured. Enhance with hierarchy:

```typescript
// src/lib/permissions.ts

/**
 * Role hierarchy - higher roles inherit lower role permissions
 */
export const ROLE_HIERARCHY: Record<Role, Role[]> = {
  SUPER_ADMIN: [], // No inheritance, has all
  
  // Organization level
  OWNER: ['ADMIN', 'MEMBER', 'VIEWER'],
  ADMIN: ['MEMBER', 'VIEWER'],
  MEMBER: ['VIEWER'],
  VIEWER: [],
  
  // Store level
  STORE_ADMIN: ['SALES_MANAGER', 'INVENTORY_MANAGER', 'CUSTOMER_SERVICE', 'CONTENT_MANAGER', 'MARKETING_MANAGER'],
  SALES_MANAGER: [],
  INVENTORY_MANAGER: [],
  CUSTOMER_SERVICE: [],
  CONTENT_MANAGER: [],
  MARKETING_MANAGER: [],
  DELIVERY_BOY: [],
  
  CUSTOMER: [],
};

/**
 * Get all permissions for a role including inherited
 */
export function getEffectivePermissions(role: Role): Permission[] {
  const directPermissions = ROLE_PERMISSIONS[role] || [];
  const inheritedRoles = ROLE_HIERARCHY[role] || [];
  
  const inheritedPermissions = inheritedRoles.flatMap(
    inheritedRole => ROLE_PERMISSIONS[inheritedRole] || []
  );
  
  // Deduplicate and return
  return [...new Set([...directPermissions, ...inheritedPermissions])];
}

/**
 * Check permission with scope awareness
 */
export function hasPermissionWithScope(
  role: Role,
  permission: Permission,
  context: { resourceOwnerId?: string; userId?: string; storeId?: string }
): boolean {
  const permissions = getEffectivePermissions(role);
  
  // Check for wildcard
  if (permissions.includes('*')) return true;
  
  // Parse permission format: resource:action:scope
  const [resource, action, scope = 'store'] = permission.split(':');
  
  // Check direct match
  if (permissions.includes(permission)) return true;
  
  // Check without scope (defaults to store scope)
  if (permissions.includes(`${resource}:${action}`)) return true;
  
  // Check wildcard patterns
  if (permissions.includes(`${resource}:*`)) return true;
  if (permissions.includes(`${resource}:${action}:*`)) return true;
  
  // Handle :own scope
  if (scope === 'own' && context.resourceOwnerId === context.userId) {
    return permissions.includes(`${resource}:${action}:own`);
  }
  
  return false;
}
```

### 3.3 Permission Enforcement Patterns

#### Server Component Pattern

```typescript
// src/lib/auth/require-permission.ts
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { hasPermission } from '@/lib/permissions';
import { redirect } from 'next/navigation';

export async function requirePermission(
  permission: string,
  options?: { redirectTo?: string }
) {
  const session = await getServerSession(authOptions);
  
  if (!session?.user) {
    redirect('/login');
  }
  
  const userRole = session.user.role as Role;
  
  if (!hasPermission(userRole, permission)) {
    if (options?.redirectTo) {
      redirect(options.redirectTo);
    }
    throw new Error(`Permission denied: ${permission}`);
  }
  
  return session;
}

// Usage in Server Component
export default async function ProductsPage() {
  await requirePermission('products:read');
  
  const products = await getProducts();
  return <ProductList products={products} />;
}
```

#### API Route Pattern

```typescript
// src/lib/auth/api-auth.ts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { hasPermission } from '@/lib/permissions';

export function withPermission(
  permission: string,
  handler: (req: NextRequest, context: { session: Session }) => Promise<NextResponse>
) {
  return async (req: NextRequest) => {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    if (!hasPermission(session.user.role as Role, permission)) {
      return NextResponse.json(
        { error: 'Forbidden', required: permission },
        { status: 403 }
      );
    }
    
    return handler(req, { session });
  };
}

// Usage
export const GET = withPermission('products:read', async (req, { session }) => {
  const products = await getProducts(session.user.storeId);
  return NextResponse.json(products);
});
```

#### React Component Pattern

```typescript
// src/components/can-access.tsx (enhanced)
"use client";

import { useSession } from 'next-auth/react';
import { hasPermission, type Permission } from '@/lib/permissions';
import { Role } from '@prisma/client';

interface CanAccessProps {
  permission: Permission | Permission[];
  requireAll?: boolean; // If true, require ALL permissions; if false, require ANY
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function CanAccess({
  permission,
  requireAll = false,
  children,
  fallback = null
}: CanAccessProps) {
  const { data: session } = useSession();
  
  if (!session?.user) {
    return <>{fallback}</>;
  }
  
  const role = session.user.role as Role;
  const permissions = Array.isArray(permission) ? permission : [permission];
  
  const hasAccess = requireAll
    ? permissions.every(p => hasPermission(role, p))
    : permissions.some(p => hasPermission(role, p));
  
  if (!hasAccess) {
    return <>{fallback}</>;
  }
  
  return <>{children}</>;
}

// Usage
<CanAccess permission="products:create">
  <Button onClick={handleCreate}>Create Product</Button>
</CanAccess>

<CanAccess permission={['orders:update', 'orders:delete']} requireAll>
  <Button onClick={handleManageOrder}>Manage Order</Button>
</CanAccess>
```

---

## 4. UI/UX Best Practices

### 4.1 Organization Switcher Patterns

Your current `organization-selector.tsx` follows good patterns. Enhancements:

```typescript
// src/components/organization-switcher.tsx
"use client";

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Check, ChevronDown, Building2, Plus, Settings } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

interface Organization {
  id: string;
  name: string;
  slug: string;
  image?: string | null;
  role: string; // User's role in this org
}

interface OrganizationSwitcherProps {
  organizations: Organization[];
  currentOrgId: string;
}

export function OrganizationSwitcher({
  organizations,
  currentOrgId
}: OrganizationSwitcherProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const currentOrg = organizations.find(o => o.id === currentOrgId);
  
  const handleSwitch = async (orgId: string) => {
    // Set cookie and refresh
    document.cookie = `selected_organization_id=${orgId}; path=/; max-age=${30 * 24 * 60 * 60}`;
    
    startTransition(() => {
      router.refresh();
    });
  };
  
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className="w-full justify-between px-2"
          disabled={isPending}
        >
          <div className="flex items-center gap-2">
            <Avatar className="h-6 w-6">
              <AvatarImage src={currentOrg?.image ?? undefined} />
              <AvatarFallback className="text-xs">
                {currentOrg?.name?.charAt(0) ?? 'O'}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col items-start text-sm">
              <span className="font-medium">{currentOrg?.name}</span>
              <span className="text-xs text-muted-foreground">{currentOrg?.role}</span>
            </div>
          </div>
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent align="start" className="w-[240px]">
        <DropdownMenuLabel>Organizations</DropdownMenuLabel>
        <DropdownMenuSeparator />
        
        {organizations.map((org) => (
          <DropdownMenuItem
            key={org.id}
            onClick={() => handleSwitch(org.id)}
            className="flex items-center justify-between"
          >
            <div className="flex items-center gap-2">
              <Avatar className="h-5 w-5">
                <AvatarImage src={org.image ?? undefined} />
                <AvatarFallback className="text-xs">
                  {org.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col">
                <span className="text-sm">{org.name}</span>
                <span className="text-xs text-muted-foreground">{org.role}</span>
              </div>
            </div>
            {org.id === currentOrgId && (
              <Check className="h-4 w-4 text-primary" />
            )}
          </DropdownMenuItem>
        ))}
        
        <DropdownMenuSeparator />
        
        <DropdownMenuItem onClick={() => router.push('/organizations/new')}>
          <Plus className="mr-2 h-4 w-4" />
          Create Organization
        </DropdownMenuItem>
        
        <DropdownMenuItem onClick={() => router.push('/settings/organization')}>
          <Settings className="mr-2 h-4 w-4" />
          Organization Settings
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
```

### 4.2 Store Selector with Context

```typescript
// src/components/store-switcher.tsx
"use client";

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Check, ChevronsUpDown, Store, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

interface StoreOption {
  id: string;
  name: string;
  slug: string;
  subscriptionPlan: string;
  subscriptionStatus: string;
}

interface StoreSwitcherProps {
  stores: StoreOption[];
  currentStoreId: string | null;
  canCreateStore: boolean;
}

export function StoreSwitcher({
  stores,
  currentStoreId,
  canCreateStore
}: StoreSwitcherProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  
  const currentStore = stores.find(s => s.id === currentStoreId);
  
  const handleSelect = (storeId: string) => {
    document.cookie = `selected_store_id=${storeId}; path=/; max-age=${30 * 24 * 60 * 60}`;
    setOpen(false);
    
    startTransition(() => {
      router.refresh();
    });
  };
  
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'bg-green-500';
      case 'TRIAL': return 'bg-blue-500';
      case 'PAST_DUE': return 'bg-yellow-500';
      default: return 'bg-gray-500';
    }
  };
  
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-[250px] justify-between"
          disabled={isPending}
        >
          {currentStore ? (
            <div className="flex items-center gap-2">
              <Store className="h-4 w-4" />
              <span className="truncate">{currentStore.name}</span>
              <Badge variant="outline" className="ml-auto text-xs">
                {currentStore.subscriptionPlan}
              </Badge>
            </div>
          ) : (
            <span className="text-muted-foreground">Select store...</span>
          )}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      
      <PopoverContent className="w-[250px] p-0">
        <Command>
          <CommandInput placeholder="Search stores..." />
          <CommandList>
            <CommandEmpty>No stores found.</CommandEmpty>
            <CommandGroup heading="Your Stores">
              {stores.map((store) => (
                <CommandItem
                  key={store.id}
                  value={store.id}
                  onSelect={() => handleSelect(store.id)}
                >
                  <div className="flex w-full items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div
                        className={cn(
                          "h-2 w-2 rounded-full",
                          getStatusColor(store.subscriptionStatus)
                        )}
                      />
                      <span>{store.name}</span>
                    </div>
                    {store.id === currentStoreId && (
                      <Check className="h-4 w-4" />
                    )}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
            
            {canCreateStore && (
              <>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem onSelect={() => router.push('/stores/new')}>
                    <Plus className="mr-2 h-4 w-4" />
                    Create New Store
                  </CommandItem>
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
```

### 4.3 Onboarding Flow Best Practices

```typescript
// src/app/onboarding/page.tsx
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { OnboardingWizard } from '@/components/onboarding/wizard';

export default async function OnboardingPage() {
  const session = await getServerSession(authOptions);
  
  if (!session?.user) {
    redirect('/login');
  }
  
  // Check onboarding status
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: {
      memberships: { include: { organization: { include: { store: true } } } },
    },
  });
  
  // Determine onboarding step
  const hasOrganization = user?.memberships && user.memberships.length > 0;
  const hasStore = user?.memberships?.some(m => m.organization.store);
  
  if (hasOrganization && hasStore) {
    redirect('/dashboard');
  }
  
  return (
    <OnboardingWizard
      currentStep={hasOrganization ? 'store' : 'organization'}
      userId={session.user.id}
    />
  );
}

// src/components/onboarding/wizard.tsx
"use client";

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { OrganizationStep } from './steps/organization-step';
import { StoreStep } from './steps/store-step';
import { InviteTeamStep } from './steps/invite-team-step';
import { CompleteStep } from './steps/complete-step';

const STEPS = ['organization', 'store', 'invite', 'complete'] as const;
type Step = typeof STEPS[number];

interface OnboardingWizardProps {
  currentStep: Step;
  userId: string;
}

export function OnboardingWizard({ currentStep, userId }: OnboardingWizardProps) {
  const [step, setStep] = useState<Step>(currentStep);
  const [data, setData] = useState({
    organizationId: '',
    storeId: '',
  });
  
  const currentStepIndex = STEPS.indexOf(step);
  const progress = ((currentStepIndex + 1) / STEPS.length) * 100;
  
  const handleNext = (stepData: Partial<typeof data>) => {
    setData(prev => ({ ...prev, ...stepData }));
    const nextIndex = currentStepIndex + 1;
    if (nextIndex < STEPS.length) {
      setStep(STEPS[nextIndex]);
    }
  };
  
  return (
    <div className="container max-w-2xl py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Welcome to StormCom</h1>
        <p className="text-muted-foreground">
          Let's get your store set up in just a few steps.
        </p>
      </div>
      
      <Progress value={progress} className="mb-8" />
      
      <Card>
        <CardHeader>
          <CardTitle>
            Step {currentStepIndex + 1} of {STEPS.length}
          </CardTitle>
          <CardDescription>
            {step === 'organization' && 'Create your organization'}
            {step === 'store' && 'Set up your store'}
            {step === 'invite' && 'Invite your team'}
            {step === 'complete' && 'You\'re all set!'}
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          {step === 'organization' && (
            <OrganizationStep
              userId={userId}
              onComplete={(orgId) => handleNext({ organizationId: orgId })}
            />
          )}
          {step === 'store' && (
            <StoreStep
              organizationId={data.organizationId}
              onComplete={(storeId) => handleNext({ storeId })}
            />
          )}
          {step === 'invite' && (
            <InviteTeamStep
              organizationId={data.organizationId}
              storeId={data.storeId}
              onComplete={() => handleNext({})}
              onSkip={() => handleNext({})}
            />
          )}
          {step === 'complete' && (
            <CompleteStep
              organizationId={data.organizationId}
              storeId={data.storeId}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
```

### 4.4 Member Invitation Workflow

```typescript
// src/lib/services/invitation.service.ts
import { prisma } from '@/lib/prisma';
import { Resend } from 'resend';
import crypto from 'crypto';

const resend = new Resend(process.env.RESEND_API_KEY);

interface InviteMemberInput {
  email: string;
  role: Role;
  organizationId: string;
  storeId?: string;
  invitedBy: string;
}

export class InvitationService {
  /**
   * Send organization membership invitation
   */
  async inviteToOrganization(input: InviteMemberInput) {
    const { email, role, organizationId, invitedBy } = input;
    
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });
    
    // Check if already a member
    if (existingUser) {
      const existingMembership = await prisma.membership.findUnique({
        where: {
          userId_organizationId: {
            userId: existingUser.id,
            organizationId,
          },
        },
      });
      
      if (existingMembership) {
        throw new Error('User is already a member of this organization');
      }
    }
    
    // Generate secure invite token
    const inviteToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
    
    // Create pending membership with invite
    const membership = await prisma.membership.create({
      data: {
        userId: existingUser?.id ?? 'pending', // Will be updated on accept
        organizationId,
        role,
        status: 'PENDING_INVITE',
        invitedBy,
        invitedAt: new Date(),
        inviteToken,
        expiresAt,
      },
      include: {
        organization: true,
      },
    });
    
    // Send invitation email
    const inviteUrl = `${process.env.NEXTAUTH_URL}/invite/accept?token=${inviteToken}`;
    
    await resend.emails.send({
      from: process.env.EMAIL_FROM!,
      to: email,
      subject: `You've been invited to join ${membership.organization.name}`,
      html: `
        <h1>You've been invited!</h1>
        <p>You've been invited to join <strong>${membership.organization.name}</strong> as a ${role}.</p>
        <a href="${inviteUrl}" style="display: inline-block; padding: 12px 24px; background: #000; color: #fff; text-decoration: none; border-radius: 6px;">
          Accept Invitation
        </a>
        <p>This invitation expires in 7 days.</p>
      `,
    });
    
    return { membership, inviteUrl };
  }
  
  /**
   * Accept invitation and activate membership
   */
  async acceptInvitation(token: string, userId: string) {
    const membership = await prisma.membership.findUnique({
      where: { inviteToken: token },
      include: { organization: true },
    });
    
    if (!membership) {
      throw new Error('Invalid invitation token');
    }
    
    if (membership.expiresAt && membership.expiresAt < new Date()) {
      throw new Error('Invitation has expired');
    }
    
    if (membership.status !== 'PENDING_INVITE') {
      throw new Error('Invitation has already been used');
    }
    
    // Update membership with actual user
    const updatedMembership = await prisma.membership.update({
      where: { id: membership.id },
      data: {
        userId,
        status: 'ACTIVE',
        acceptedAt: new Date(),
        inviteToken: null, // Clear token after use
      },
      include: { organization: true },
    });
    
    return updatedMembership;
  }
}
```

---

## 5. Next.js 16 Specific Patterns

### 5.1 Server Components for Multi-Tenant Data Fetching

```typescript
// src/lib/queries/products.ts
import { cache } from 'react';
import prisma from '@/lib/prisma';
import { getTenantContext } from '@/lib/tenant-context';

/**
 * Cached product query - deduped per request
 */
export const getProducts = cache(async (options?: {
  status?: ProductStatus;
  limit?: number;
}) => {
  const context = await getTenantContext();
  
  if (!context?.storeId) {
    return [];
  }
  
  return prisma.product.findMany({
    where: {
      storeId: context.storeId, // CRITICAL: Always filter by tenant
      deletedAt: null,
      ...(options?.status && { status: options.status }),
    },
    include: {
      category: true,
      brand: true,
      _count: { select: { variants: true, reviews: true } },
    },
    take: options?.limit,
    orderBy: { createdAt: 'desc' },
  });
});

/**
 * Product by ID with tenant validation
 */
export const getProduct = cache(async (id: string) => {
  const context = await getTenantContext();
  
  const product = await prisma.product.findFirst({
    where: {
      id,
      storeId: context?.storeId ?? '', // Ensure tenant match
      deletedAt: null,
    },
    include: {
      category: true,
      brand: true,
      variants: true,
      attributes: { include: { attribute: true } },
    },
  });
  
  if (!product) {
    throw new Error('Product not found');
  }
  
  return product;
});
```

### 5.2 Proxy Configuration for Tenant Resolution

```typescript
// proxy.ts (Next.js 16 Proxy - formerly middleware.ts)
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { extractSubdomain, shouldSkipSubdomainRouting } from '@/lib/subdomain';

export function middleware(request: NextRequest) {
  const hostname = request.headers.get('host') || '';
  const pathname = request.nextUrl.pathname;
  
  // Extract subdomain
  const subdomain = extractSubdomain(hostname);
  
  // Skip if not applicable
  if (shouldSkipSubdomainRouting(subdomain, pathname)) {
    return NextResponse.next();
  }
  
  // Rewrite storefront routes to /storefront/[subdomain]/path
  const url = request.nextUrl.clone();
  url.pathname = `/storefront/${subdomain}${pathname}`;
  
  // Pass subdomain context to downstream
  const response = NextResponse.rewrite(url);
  response.headers.set('x-store-subdomain', subdomain);
  
  return response;
}

export const config = {
  matcher: [
    // Match all paths except static files and API
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};
```

### 5.3 Cookie-Based Tenant Context Management

```typescript
// src/lib/get-current-context.ts
import { cookies, headers } from 'next/headers';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { cache } from 'react';
import prisma from '@/lib/prisma';

export interface CurrentContext {
  user: {
    id: string;
    email: string;
    isSuperAdmin: boolean;
  };
  organization: {
    id: string;
    name: string;
    slug: string;
  } | null;
  store: {
    id: string;
    name: string;
    slug: string;
  } | null;
  role: Role;
  permissions: string[];
}

/**
 * Get fully resolved tenant context from session and cookies
 * Cached per-request for efficiency
 */
export const getCurrentContext = cache(async (): Promise<CurrentContext | null> => {
  const session = await getServerSession(authOptions);
  
  if (!session?.user) {
    return null;
  }
  
  const cookieStore = await cookies();
  const selectedOrgId = cookieStore.get('selected_organization_id')?.value;
  const selectedStoreId = cookieStore.get('selected_store_id')?.value;
  
  // Super admins have global access
  if (session.user.isSuperAdmin) {
    let organization = null;
    let store = null;
    
    if (selectedOrgId) {
      organization = await prisma.organization.findUnique({
        where: { id: selectedOrgId },
        select: { id: true, name: true, slug: true },
      });
    }
    
    if (selectedStoreId) {
      store = await prisma.store.findUnique({
        where: { id: selectedStoreId },
        select: { id: true, name: true, slug: true },
      });
    }
    
    return {
      user: {
        id: session.user.id,
        email: session.user.email!,
        isSuperAdmin: true,
      },
      organization,
      store,
      role: 'SUPER_ADMIN' as Role,
      permissions: ['*'],
    };
  }
  
  // Regular users - validate membership
  const membership = await prisma.membership.findFirst({
    where: {
      userId: session.user.id,
      organizationId: selectedOrgId || undefined,
      status: 'ACTIVE',
    },
    include: {
      organization: {
        include: { store: true },
      },
    },
    orderBy: { createdAt: 'asc' }, // First org if no selection
  });
  
  if (!membership) {
    return {
      user: {
        id: session.user.id,
        email: session.user.email!,
        isSuperAdmin: false,
      },
      organization: null,
      store: null,
      role: 'VIEWER' as Role,
      permissions: [],
    };
  }
  
  // Get store-level role if applicable
  let storeRole = null;
  if (selectedStoreId && membership.organization.store?.id === selectedStoreId) {
    const storeStaff = await prisma.storeStaff.findUnique({
      where: {
        userId_storeId: {
          userId: session.user.id,
          storeId: selectedStoreId,
        },
        isActive: true,
      },
    });
    storeRole = storeStaff?.role;
  }
  
  const effectiveRole = storeRole || membership.role;
  const permissions = getEffectivePermissions(effectiveRole);
  
  return {
    user: {
      id: session.user.id,
      email: session.user.email!,
      isSuperAdmin: false,
    },
    organization: {
      id: membership.organization.id,
      name: membership.organization.name,
      slug: membership.organization.slug,
    },
    store: membership.organization.store ? {
      id: membership.organization.store.id,
      name: membership.organization.store.name,
      slug: membership.organization.store.slug,
    } : null,
    role: effectiveRole,
    permissions,
  };
});
```

---

## 6. Security Considerations

### 6.1 Cross-Tenant Data Leakage Prevention

#### Critical Security Rules

1. **ALWAYS filter by tenant ID in every query**
2. **NEVER trust client-provided tenant IDs without validation**
3. **Use database-level RLS as defense-in-depth**
4. **Audit log all cross-tenant access attempts**

#### Secure Query Pattern

```typescript
// src/lib/queries/secure-query.ts

/**
 * Secure query wrapper that enforces tenant filtering
 */
export function createSecureQuery<TArgs extends { storeId?: string }, TResult>(
  queryFn: (args: TArgs & { storeId: string }) => Promise<TResult>
) {
  return async (args: Omit<TArgs, 'storeId'>): Promise<TResult> => {
    const context = await getCurrentContext();
    
    if (!context) {
      throw new Error('Authentication required');
    }
    
    if (!context.store?.id) {
      throw new Error('Store context required');
    }
    
    // Inject verified store ID
    return queryFn({ ...args, storeId: context.store.id } as TArgs & { storeId: string });
  };
}

// Usage
const getSecureProducts = createSecureQuery(async ({ storeId, status }) => {
  return prisma.product.findMany({
    where: { storeId, status, deletedAt: null },
  });
});
```

#### API Route Security Middleware

```typescript
// src/lib/middleware/tenant-security.ts
import { NextRequest, NextResponse } from 'next/server';
import { getCurrentContext } from '@/lib/get-current-context';

export function withTenantSecurity(
  handler: (
    req: NextRequest,
    context: NonNullable<Awaited<ReturnType<typeof getCurrentContext>>>
  ) => Promise<NextResponse>
) {
  return async (req: NextRequest) => {
    const context = await getCurrentContext();
    
    if (!context) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Validate tenant access for store-scoped resources
    const storeId = req.nextUrl.searchParams.get('storeId') 
      || req.headers.get('x-store-id');
    
    if (storeId && storeId !== context.store?.id && !context.user.isSuperAdmin) {
      // Log security event
      console.warn('[SECURITY] Cross-tenant access attempt', {
        userId: context.user.id,
        requestedStore: storeId,
        userStore: context.store?.id,
        path: req.nextUrl.pathname,
      });
      
      return NextResponse.json(
        { error: 'Forbidden: Invalid tenant access' },
        { status: 403 }
      );
    }
    
    return handler(req, context);
  };
}
```

### 6.2 Session Management Across Tenants

```typescript
// src/lib/auth.ts - Enhanced JWT callbacks
callbacks: {
  async jwt({ token, user, trigger, session }) {
    if (user) {
      token.sub = user.id;
      token.isSuperAdmin = (user as any).isSuperAdmin || false;
    }
    
    // Handle session update (e.g., org/store switch)
    if (trigger === 'update' && session) {
      // Validate new context before accepting
      if (session.selectedOrganizationId) {
        const hasAccess = await validateOrgAccess(
          token.sub!,
          session.selectedOrganizationId
        );
        
        if (hasAccess) {
          token.selectedOrganizationId = session.selectedOrganizationId;
        }
      }
      
      if (session.selectedStoreId) {
        const hasAccess = await validateStoreAccess(
          token.sub!,
          session.selectedStoreId
        );
        
        if (hasAccess) {
          token.selectedStoreId = session.selectedStoreId;
        }
      }
    }
    
    return token;
  },
  
  async session({ session, token }) {
    if (token && session.user) {
      session.user.id = token.sub!;
      session.user.isSuperAdmin = token.isSuperAdmin as boolean;
      session.user.selectedOrganizationId = token.selectedOrganizationId as string | undefined;
      session.user.selectedStoreId = token.selectedStoreId as string | undefined;
    }
    return session;
  },
}
```

### 6.3 Audit Logging Best Practices

```typescript
// src/lib/security/audit.ts - Enhanced with tenant context

interface AuditEntry {
  id: string;
  timestamp: Date;
  userId: string;
  userEmail: string;
  action: AuditAction;
  resource: string;
  resourceId: string;
  
  // Tenant context
  organizationId?: string;
  storeId?: string;
  
  // Request context
  ipAddress?: string;
  userAgent?: string;
  requestPath?: string;
  
  // Security context
  permission?: string;
  allowed: boolean;
  
  // Change tracking
  previousValue?: unknown;
  newValue?: unknown;
  
  // Cross-tenant detection
  isCrossTenantAttempt?: boolean;
}

export async function logAuditEvent(
  entry: Omit<AuditEntry, 'id' | 'timestamp'>
) {
  // Detect cross-tenant access attempts
  const context = await getCurrentContext();
  const isCrossTenantAttempt = 
    entry.storeId && 
    context?.store?.id && 
    entry.storeId !== context.store.id;
  
  const auditRecord = await prisma.auditLog.create({
    data: {
      ...entry,
      isCrossTenantAttempt,
      timestamp: new Date(),
    },
  });
  
  // Alert on suspicious activity
  if (isCrossTenantAttempt) {
    await alertSecurityTeam({
      type: 'CROSS_TENANT_ACCESS_ATTEMPT',
      userId: entry.userId,
      details: entry,
    });
  }
  
  return auditRecord;
}
```

---

## 7. Scalability Patterns

### 7.1 Caching Strategies for Multi-Tenant Data

#### Per-Tenant Cache Keys

```typescript
// src/lib/cache.ts
import { unstable_cache } from 'next/cache';

/**
 * Create tenant-scoped cache key
 */
function tenantCacheKey(baseKey: string, storeId: string): string[] {
  return [`tenant:${storeId}`, baseKey];
}

/**
 * Cached product query with tenant isolation
 */
export const getCachedProducts = (storeId: string) => 
  unstable_cache(
    async () => {
      return prisma.product.findMany({
        where: { storeId, deletedAt: null, status: 'ACTIVE' },
        orderBy: { createdAt: 'desc' },
      });
    },
    tenantCacheKey('products:list', storeId),
    {
      tags: [`store:${storeId}`, `store:${storeId}:products`],
      revalidate: 60, // 1 minute
    }
  );

/**
 * Invalidate cache for specific tenant
 */
export async function invalidateTenantCache(storeId: string, resource?: string) {
  const { revalidateTag } = await import('next/cache');
  
  if (resource) {
    revalidateTag(`store:${storeId}:${resource}`);
  } else {
    revalidateTag(`store:${storeId}`);
  }
}
```

### 7.2 Database Query Optimization

```typescript
// src/lib/queries/optimized.ts

/**
 * Optimized paginated query with cursor-based pagination
 */
export async function getPaginatedProducts(options: {
  storeId: string;
  cursor?: string;
  limit?: number;
  filters?: ProductFilters;
}) {
  const { storeId, cursor, limit = 20, filters } = options;
  
  const where: Prisma.ProductWhereInput = {
    storeId,
    deletedAt: null,
    ...(filters?.status && { status: filters.status }),
    ...(filters?.categoryId && { categoryId: filters.categoryId }),
    ...(filters?.minPrice && { price: { gte: filters.minPrice } }),
    ...(filters?.maxPrice && { price: { lte: filters.maxPrice } }),
  };
  
  // Use cursor pagination for better performance with large datasets
  const products = await prisma.product.findMany({
    where,
    take: limit + 1, // Take one extra to check if there's more
    cursor: cursor ? { id: cursor } : undefined,
    skip: cursor ? 1 : 0,
    orderBy: [
      { createdAt: 'desc' },
      { id: 'asc' }, // Stable sort
    ],
    include: {
      category: { select: { id: true, name: true, slug: true } },
      brand: { select: { id: true, name: true } },
    },
  });
  
  const hasMore = products.length > limit;
  const items = hasMore ? products.slice(0, -1) : products;
  
  return {
    items,
    nextCursor: hasMore ? items[items.length - 1].id : null,
    hasMore,
  };
}
```

### 7.3 Resource Limits Per Tenant

```typescript
// src/lib/limits.ts

const PLAN_LIMITS: Record<SubscriptionPlan, ResourceLimits> = {
  FREE: {
    products: 10,
    orders: 100,
    storage: 100 * 1024 * 1024, // 100MB
    apiRequestsPerDay: 1000,
    staffMembers: 2,
  },
  BASIC: {
    products: 100,
    orders: 1000,
    storage: 1 * 1024 * 1024 * 1024, // 1GB
    apiRequestsPerDay: 10000,
    staffMembers: 5,
  },
  PRO: {
    products: 1000,
    orders: 10000,
    storage: 10 * 1024 * 1024 * 1024, // 10GB
    apiRequestsPerDay: 100000,
    staffMembers: 25,
  },
  ENTERPRISE: {
    products: Infinity,
    orders: Infinity,
    storage: Infinity,
    apiRequestsPerDay: Infinity,
    staffMembers: Infinity,
  },
};

/**
 * Check if tenant is within resource limits
 */
export async function checkResourceLimit(
  storeId: string,
  resource: keyof ResourceLimits,
  increment: number = 0
): Promise<{ allowed: boolean; current: number; limit: number }> {
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: {
      subscriptionPlan: true,
      _count: {
        select: {
          products: true,
          orders: true,
          staff: true,
        },
      },
    },
  });
  
  if (!store) {
    throw new Error('Store not found');
  }
  
  const limits = PLAN_LIMITS[store.subscriptionPlan];
  const limit = limits[resource];
  
  let current: number;
  switch (resource) {
    case 'products':
      current = store._count.products;
      break;
    case 'orders':
      current = store._count.orders;
      break;
    case 'staffMembers':
      current = store._count.staff;
      break;
    default:
      current = 0;
  }
  
  return {
    allowed: current + increment <= limit,
    current,
    limit,
  };
}

/**
 * Rate limiting per tenant
 */
export async function checkRateLimit(
  storeId: string,
  action: string
): Promise<{ allowed: boolean; remaining: number; resetAt: Date }> {
  const key = `ratelimit:${storeId}:${action}`;
  const window = 60 * 1000; // 1 minute
  const maxRequests = 100;
  
  // Use Redis in production
  // For now, use in-memory (not suitable for multi-instance)
  const now = Date.now();
  const windowStart = now - window;
  
  // Implementation would use Redis INCR with EXPIRE
  // This is a simplified version
  
  return {
    allowed: true,
    remaining: maxRequests,
    resetAt: new Date(now + window),
  };
}
```

---

## 8. Implementation Recommendations for StormCom

### 8.1 Current State Assessment

**Strengths:**
- ✅ Well-designed Organization → Store → User hierarchy
- ✅ Comprehensive role definitions with granular permissions
- ✅ Cookie-based organization/store selection
- ✅ Subdomain and custom domain support
- ✅ StoreStaff model with custom role support
- ✅ Audit logging foundation

**Areas for Enhancement:**
- 🔧 Add PostgreSQL Row-Level Security for defense-in-depth
- 🔧 Implement invitation workflow with secure tokens
- 🔧 Add role hierarchy for permission inheritance
- 🔧 Enhance caching with per-tenant cache tags
- 🔧 Add resource limit enforcement middleware

### 8.2 Priority Implementation Order

#### Phase 1: Security Hardening (Week 1-2)
1. Implement PostgreSQL RLS policies for core tables
2. Add cross-tenant access detection and alerting
3. Enhance API route security middleware
4. Add comprehensive audit logging

#### Phase 2: RBAC Enhancement (Week 2-3)
1. Implement role hierarchy with inheritance
2. Add permission scope awareness (:own, :store, :org)
3. Create reusable permission enforcement hooks
4. Add CanAccess component enhancements

#### Phase 3: UX Improvements (Week 3-4)
1. Enhanced organization/store switchers with keyboard navigation
2. Onboarding wizard with step-by-step guidance
3. Member invitation workflow with email notifications
4. Settings pages for organization and store management

#### Phase 4: Scalability (Week 4-5)
1. Implement per-tenant caching with Next.js cache tags
2. Add cursor-based pagination for large datasets
3. Resource limit enforcement middleware
4. Rate limiting per tenant

### 8.3 Code Quality Checklist

```typescript
// Every database query MUST include tenant filter
✅ prisma.product.findMany({ where: { storeId, ... } })
❌ prisma.product.findMany({ where: { name: '...' } })

// Every API route MUST validate tenant access
✅ export const GET = withTenantSecurity(async (req, context) => { ... })
❌ export async function GET(req) { const storeId = req.params.storeId; ... }

// Every mutation MUST log audit event
✅ await logAuditEvent({ action: 'CREATE', resource: 'product', ... })
❌ await prisma.product.create({ data }); return data;

// Every cache key MUST include tenant scope
✅ unstable_cache(fn, [`tenant:${storeId}`, 'products'], { tags: [...] })
❌ unstable_cache(fn, ['products'], { revalidate: 60 })
```

### 8.4 Testing Checklist

```markdown
## Multi-Tenant Security Tests

- [ ] User A cannot access User B's organization data
- [ ] User A cannot access Store B's products/orders/customers
- [ ] API rejects requests with mismatched storeId
- [ ] Audit logs capture all cross-tenant access attempts
- [ ] RLS policies block direct database access attempts
- [ ] Session invalidation on organization switch
- [ ] Invitation tokens expire correctly
- [ ] Revoked memberships lose access immediately
```

---

## Conclusion

This guide provides comprehensive patterns for implementing robust multi-tenant organization and store management in StormCom. The key principles are:

1. **Defense in Depth**: Use both application-level and database-level (RLS) tenant isolation
2. **Explicit Tenant Context**: Always require and validate tenant IDs
3. **Permission Inheritance**: Implement hierarchical RBAC for maintainability
4. **Secure by Default**: Design APIs and queries to fail closed
5. **Audit Everything**: Log all access for compliance and debugging
6. **Cache Smartly**: Per-tenant cache keys prevent data leakage

Following these patterns will ensure StormCom provides secure, scalable, and user-friendly multi-tenant functionality for your e-commerce platform.
