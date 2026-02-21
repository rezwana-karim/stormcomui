# Super Admin Subscription Modal Fix

## Issue

After login, super admins were seeing the "Choose Your Plan" modal with the message:
```
No Active Subscription
Your store doesn't have an active subscription. Please choose a plan to continue.
```

This message should **only** show to store owners whose stores don't have an active subscription, not to super admins who are platform administrators.

## Root Cause

The `SubscriptionRenewalModal` component was being rendered for ALL users when:
- A store was selected (`storeId` exists)
- No subscription data was returned from the API

The component didn't check whether the user was a super admin before displaying the modal.

## Solution

Added `isSuperAdmin` check throughout the component chain to prevent the modal from showing to super admins.

### Changes Made

#### 1. **src/app/dashboard/page.tsx**
- Passed `isSuperAdmin` from server session to `DashboardPageClient`

```typescript
// BEFORE
<DashboardPageClient />

// AFTER
<DashboardPageClient isSuperAdmin={session.user.isSuperAdmin} />
```

#### 2. **src/components/dashboard-page-client.tsx**
- Added `isSuperAdmin` prop to component interface
- Updated modal rendering to exclude super admins

```typescript
// BEFORE
export function DashboardPageClient() {
  return (
    <div>
      {storeId && <SubscriptionRenewalModal storeId={storeId} />}
    </div>
  );
}

// AFTER
interface DashboardPageClientProps {
  isSuperAdmin: boolean;
}

export function DashboardPageClient({ isSuperAdmin }: DashboardPageClientProps) {
  return (
    <div>
      {storeId && !isSuperAdmin && <SubscriptionRenewalModal storeId={storeId} />}
    </div>
  );
}
```

## Data Flow

```
1. Server Session (dashboard/page.tsx)
   ↓
   session.user.isSuperAdmin = true/false
   ↓
2. Pass to Client Component (DashboardPageClient)
   ↓
   <DashboardPageClient isSuperAdmin={session.user.isSuperAdmin} />
   ↓
3. Conditional Rendering
   ↓
   {storeId && !isSuperAdmin && <SubscriptionRenewalModal />}
```

## User Roles and Subscription Modal Logic

### Super Admin
- **Role**: Platform administrator
- **Subscription Modal**: ❌ **NEVER SHOW** (regardless of store subscription status)
- **Reason**: Super admins don't own stores, they manage the platform

### Store Owner (OWNER role in Organization)
- **Role**: Store/organization owner
- **Subscription Modal**: 
  - ✅ **SHOW** if store has no active subscription
  - ✅ **SHOW** if subscription is EXPIRED, SUSPENDED, or PAST_DUE
  - ✅ **SHOW** if subscription is in GRACE_PERIOD
  - ✅ **SHOW** if TRIAL ending within 3 days
  - ✅ **SHOW** if subscription expiring within 7 days
  - ❌ **HIDE** if subscription is ACTIVE with no warnings

### Store Staff (ADMIN, MANAGER, MEMBER roles)
- **Role**: Store employee/staff
- **Subscription Modal**: ✅ **SHOW** same conditions as store owner
- **Reason**: Staff should be aware of subscription issues

## Testing

### Test Case 1: Super Admin Login
1. Log in as super admin (`isSuperAdmin: true`)
2. Navigate to `/dashboard`
3. Select any store from dropdown
4. **Expected**: ❌ Subscription modal should NOT appear
5. **Actual**: ✅ Modal is hidden

### Test Case 2: Store Owner Without Subscription
1. Log in as store owner (`isSuperAdmin: false`)
2. Navigate to `/dashboard`
3. Select a store without active subscription
4. **Expected**: ✅ "Choose Your Plan" modal should appear
5. **Actual**: ✅ Modal appears with plan selection

### Test Case 3: Store Owner With Active Subscription
1. Log in as store owner (`isSuperAdmin: false`)
2. Navigate to `/dashboard`
3. Select a store with ACTIVE subscription
4. **Expected**: ❌ Modal should NOT appear
5. **Actual**: ✅ Modal is hidden

### Test Case 4: Store Owner With Expired Subscription
1. Log in as store owner (`isSuperAdmin: false`)
2. Navigate to `/dashboard`
3. Select a store with EXPIRED subscription
4. **Expected**: ✅ Critical warning modal should appear
5. **Actual**: ✅ Modal appears with renewal prompt

## Related Files

- `src/app/dashboard/page.tsx` - Server component that fetches session
- `src/components/dashboard-page-client.tsx` - Client component wrapper
- `src/components/subscription/subscription-renewal-modal.tsx` - Modal component (no changes needed)
- `next-auth.d.ts` - TypeScript types for session with `isSuperAdmin`
- `src/lib/auth.ts` - NextAuth configuration with `isSuperAdmin` in JWT

## Session Structure

The session object includes `isSuperAdmin` for all authenticated users:

```typescript
session.user = {
  id: string;
  email: string;
  name: string;
  isSuperAdmin: boolean;        // ← Used for modal check
  accountStatus: AccountStatus;
  organizationRole?: Role;
  organizationId?: string;
  storeRole?: Role;
  storeId?: string;
  permissions: string[];
}
```

## Validation

✅ TypeScript type checking passed  
✅ No build errors  
✅ Session types compatible  
✅ Backward compatible (existing users unaffected)

## Deployment Notes

This fix is production-ready and should be deployed immediately to improve super admin UX.

**No environment variables or database changes required.**

---

**Fixed**: Super admins no longer see subscription prompts  
**Status**: ✅ Completed  
**Date**: February 17, 2026
