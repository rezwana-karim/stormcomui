# Tasks: PR 211 Merge Conflict Resolution

## Pre-Merge Preparation

### Task 1.1: Create Backup Branch
**Description**: Create a backup of the current susmoycupon branch before merge.
**Expected Outcome**: Backup branch `susmoycupon-pre-merge-backup` exists with current HEAD.
**Dependencies**: None
**Status**: ⬜ Not Started

**Commands**:
```bash
git branch susmoycupon-pre-merge-backup
git push origin susmoycupon-pre-merge-backup
```

### Task 1.2: Verify Clean Working Tree
**Description**: Ensure no uncommitted changes exist before merge.
**Expected Outcome**: `git status` shows clean working tree.
**Dependencies**: None
**Status**: ⬜ Not Started

**Commands**:
```bash
git status
# If dirty, commit or stash changes first
```

## Merge Initiation

### Task 2.1: Fetch Latest Main
**Description**: Ensure local main branch is up-to-date.
**Expected Outcome**: Local main matches origin/main.
**Dependencies**: Task 1.2
**Status**: ⬜ Not Started

**Commands**:
```bash
git fetch origin main
git checkout main
git pull origin main
git checkout susmoycupon
```

### Task 2.2: Start Merge with No-Commit
**Description**: Initiate merge without auto-committing to review conflicts.
**Expected Outcome**: Merge started, conflicts identified, no commit made.
**Dependencies**: Task 2.1
**Status**: ⬜ Not Started

**Commands**:
```bash
git merge origin/main --no-commit --no-ff
```

## Conflict Resolution - File 1: middleware.ts

### Task 3.1: Remove middleware.ts (Use Main's proxy.ts)
**Description**: Accept main branch's middleware refactoring.
**Expected Outcome**: middleware.ts deleted, proxy.ts from main preserved.
**Dependencies**: Task 2.2
**Status**: ⬜ Not Started

**Justification**: main renamed middleware.ts → proxy.ts per Next.js 16 convention. No functional changes needed.

**Commands**:
```bash
# If middleware.ts shows conflict, delete it
git rm middleware.ts
# Ensure proxy.ts is present from main
git checkout --theirs proxy.ts  # If proxy.ts has conflicts
```

**Verification**:
```bash
# Should show only proxy.ts, not middleware.ts
ls -la | grep -E "(middleware|proxy)"
```

## Conflict Resolution - File 2: orders/route.ts

### Task 4.1: Merge Order Generation Logic
**Description**: Use main's simple generation, preserve HEAD's discount validation.
**Expected Outcome**: Order route has clean generation logic + discount support.
**Dependencies**: Task 2.2
**Status**: ⬜ Not Started

**Implementation Strategy**:
1. Accept main's order number generation (no retry loop)
2. Preserve HEAD's discount validation section
3. Merge discount fields into order creation
4. Keep main's 409 error handling

**Files to Edit**:
- `src/app/api/store/[slug]/orders/route.ts`

**Key Sections to Merge**:
```typescript
// From main: Simple generation (line ~385)
const orderNumber = generateOrderNumber();

// From HEAD: Discount validation (lines ~180-195)
let discountAmount = 0;
if (validatedData.discountCode) {
  const discountResult = await discountService.applyCode(/* ... */);
  if (!discountResult.valid) {
    return NextResponse.json({ error: 'Invalid discount code' }, { status: 400 });
  }
  discountAmount = discountResult.discountAmount;
}

// From HEAD: Discount fields in order creation (line ~420)
discountAmount: discountAmount,
discountCode: validatedData.discountCode?.trim().toUpperCase() ?? null,
```

**Verification**:
```bash
npm run type-check | grep orders/route
```

## Conflict Resolution - File 3: pathao/cities/route.ts

### Task 5.1: Merge Pathao Cities Auth Logic
**Description**: Use HEAD's guest access logic with security documentation.
**Expected Outcome**: Guest checkout can access cities, authenticated users verified.
**Dependencies**: Task 2.2
**Status**: ⬜ Not Started

**Implementation Strategy**:
1. Use HEAD's auth relaxation for organizationId param
2. Add security comment explaining guest access
3. Preserve main's isSuperAdmin checks for authenticated users
4. Keep rate limiting protection

**Files to Edit**:
- `src/app/api/shipping/pathao/cities/route.ts`

**Key Logic** (lines ~15-90):
```typescript
// HEAD logic: Allow unauthenticated organizationId access
if (organizationId) {
  // SECURITY: Guest access allowed for checkout UX
  // Protected by rate limiting (10 req/min anonymous)
  // Returns empty array if Pathao not enabled (no data leakage)
  if (isAuthenticated) {
    // Still verify membership for authenticated users
    const currentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { isSuperAdmin: true },
    });
    isSuperAdmin = currentUser?.isSuperAdmin ?? false;

    if (!isSuperAdmin) {
      const membership = await prisma.membership.findFirst({
        where: { userId: session.user.id, organizationId },
      });
      if (!membership) {
        return NextResponse.json({ error: 'Access denied' }, { status: 403 });
      }
    }
  }
  pathaoService = await getPathaoService(organizationId);
}
```

**Verification**:
```bash
npm run type-check | grep pathao/cities
```

## Conflict Resolution - File 4: checkout/page.tsx

### Task 6.1: Merge Checkout Page State
**Description**: Combine coupon state (HEAD) + isOrderCompleted (main).
**Expected Outcome**: All state variables from both branches exist.
**Dependencies**: Task 2.2
**Status**: ⬜ Not Started

**State Variables to Merge**:
```typescript
// From both branches
const [isProcessing, setIsProcessing] = useState(false);
const [isOrderCompleted, setIsOrderCompleted] = useState(false);  // main
const [storeData, setStoreData] = useState<{
  organizationId: string;
  id: string;  // HEAD - added field
} | null>(null);
const [pathaoAddress, setPathaoAddress] = useState(/* ... */);

// From HEAD only
const [couponCode, setCouponCode] = useState('');
const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
const [isCouponValidating, setIsCouponValidating] = useState(false);
```

**Verification**: TypeScript compilation should pass with no errors.

### Task 6.2: Merge Store Data Fetch
**Description**: Update store data fetch to include both organizationId and id.
**Expected Outcome**: storeData has both fields for Pathao and coupon APIs.
**Dependencies**: Task 6.1
**Status**: ⬜ Not Started

**Implementation** (lines ~110-125):
```typescript
useEffect(() => {
  const fetchStoreData = async () => {
    try {
      const response = await fetch(`/api/store/${storeSlug}`);
      if (response.ok) {
        const data = await response.json();
        setStoreData({
          organizationId: data.store.organizationId,
          id: data.store.id,  // Added for coupon validation
        });
      }
    } catch (error) {
      console.error('Failed to fetch store data:', error);
    }
  };
  fetchStoreData();
}, [storeSlug]);
```

### Task 6.3: Add Coupon Handlers
**Description**: Add handleApplyCoupon and handleRemoveCoupon functions.
**Expected Outcome**: Coupon application logic functional.
**Dependencies**: Task 6.2
**Status**: ⬜ Not Started

**Implementation** (insert after storeData fetch):
```typescript
const handleApplyCoupon = async () => {
  if (!couponCode.trim()) {
    toast.error('Please enter a coupon code');
    return;
  }
  
  if (!storeData?.id) {
    toast.error('Store information not loaded');
    return;
  }
  
  setIsCouponValidating(true);
  
  try {
    const productIds = items.map(item => item.productId);
    const response = await fetch('/api/coupons/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: couponCode.toUpperCase(),
        storeId: storeData.id,
        cartTotal: subtotal,
        productIds,
      }),
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || error.error || 'Invalid coupon code');
    }
    
    const result = await response.json();
    setAppliedCoupon({
      code: result.code,
      name: result.name || result.code,
      discount: result.discount,
    });
    toast.success(`Coupon "${result.code}" applied! You saved ৳${result.discount.toFixed(2)}`);
  } catch (error) {
    console.error('Coupon validation error:', error);
    toast.error(error instanceof Error ? error.message : 'Failed to validate coupon');
  } finally {
    setIsCouponValidating(false);
  }
};

const handleRemoveCoupon = () => {
  setAppliedCoupon(null);
  setCouponCode('');
  toast.info('Coupon removed');
};
```

### Task 6.4: Update Total Calculation
**Description**: Include discount in total calculation.
**Expected Outcome**: Total reflects applied discount.
**Dependencies**: Task 6.3
**Status**: ⬜ Not Started

**Implementation** (update existing calculation):
```typescript
const subtotal = getSubtotal();
const courierTotal = getCourierTotal();
const discountAmount = appliedCoupon?.discount || 0;
const total = Math.max(0, subtotal + courierTotal - discountAmount);
```

### Task 6.5: Add Coupon UI Section
**Description**: Add coupon input/display in order summary.
**Expected Outcome**: Coupon UI visible in order summary sidebar.
**Dependencies**: Task 6.4
**Status**: ⬜ Not Started

**Location**: Insert after cart items list, before price breakdown in Order Summary Card.

**UI Code**:
```tsx
{/* Coupon Code Section */}
<div className="space-y-3">
  <Label htmlFor="couponCode">Have a coupon code?</Label>
  {appliedCoupon ? (
    <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
      <div className="flex-1">
        <p className="text-sm font-medium text-green-800 dark:text-green-200">
          {appliedCoupon.code}
        </p>
        <p className="text-xs text-green-600 dark:text-green-300">
          {appliedCoupon.name}
        </p>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={handleRemoveCoupon}
        className="text-green-800 dark:text-green-200"
      >
        Remove
      </Button>
    </div>
  ) : (
    <div className="flex gap-2">
      <Input
        id="couponCode"
        value={couponCode}
        onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
        placeholder="SAVE20"
        className="font-mono uppercase"
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            handleApplyCoupon();
          }
        }}
      />
      <Button
        type="button"
        variant="outline"
        onClick={handleApplyCoupon}
        disabled={isCouponValidating || !couponCode.trim()}
      >
        {isCouponValidating ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Applying...
          </>
        ) : (
          'Apply'
        )}
      </Button>
    </div>
  )}
</div>

<Separator />

{/* Price Breakdown */}
<div className="space-y-2 text-sm">
  {/* ... existing breakdown */}
  {appliedCoupon && (
    <div className="flex justify-between text-green-600 dark:text-green-400">
      <span className="font-medium">Discount ({appliedCoupon.code})</span>
      <span className="font-medium">-৳{appliedCoupon.discount.toFixed(2)}</span>
    </div>
  )}
</div>
```

### Task 6.6: Merge Order Submission Logic
**Description**: Combine discount payload (HEAD) + isOrderCompleted fix (main).
**Expected Outcome**: Order submission includes coupon and prevents redirect.
**Dependencies**: Task 6.5
**Status**: ⬜ Not Started

**Implementation** (onSubmit function):
```typescript
const onSubmit = async (data: CheckoutFormData) => {
  setIsProcessing(true);

  try {
    const requestPayload = {
      customer: { /* ... */ },
      shippingAddress: { /* ... */ },
      billingAddress: { /* ... */ },
      items: items.map((item) => ({ /* ... */ })),
      subtotal,
      taxAmount: 0,
      courierAmount: courierTotal,
      deliveryLocation: data.deliveryLocation,
      discountAmount: appliedCoupon?.discount || 0,  // HEAD
      discountCode: appliedCoupon?.code,              // HEAD
      totalAmount: total,
      paymentMethod: data.paymentMethod,
    };

    const response = await fetch(`/api/store/${storeSlug}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestPayload),
    });

    if (!response.ok) {
      const errorData = await response.json();
      // Use main's error handling
      if (errorData.details) {
        if (Array.isArray(errorData.details)) {
          const errorMessages = errorData.details
            .map((d) => `${d.path}: ${d.message}`)
            .join(', ');
          throw new Error(errorMessages);
        } else if (typeof errorData.details === 'string') {
          throw new Error(errorData.details);
        }
      }
      throw new Error(errorData.error || 'Failed to create order');
    }

    const result = await response.json();

    // From main: Mark order completed BEFORE clearing cart
    setIsOrderCompleted(true);

    clearCart();

    toast.success('Order placed successfully!', {
      description: 'You will receive a confirmation email shortly.',
    });

    const orderId = result.order?.id || result.id;
    const orderNumber = result.order?.orderNumber;
    const successUrl = orderNumber
      ? `/store/${storeSlug}/checkout/success?orderId=${orderId}&orderNumber=${encodeURIComponent(orderNumber)}`
      : `/store/${storeSlug}/checkout/success?orderId=${orderId}`;
    router.push(successUrl);
  } catch (error) {
    console.error('Checkout error:', error);
    toast.error('Checkout failed', {
      description: error instanceof Error ? error.message : 'Please try again.',
    });
  } finally {
    setIsProcessing(false);
  }
};
```

### Task 6.7: Update Empty Cart Redirect Logic
**Description**: Use isOrderCompleted to prevent redirect after successful order.
**Expected Outcome**: No redirect to cart page after order completion.
**Dependencies**: Task 6.6
**Status**: ⬜ Not Started

**Implementation** (existing useEffect):
```typescript
useEffect(() => {
  if (items.length === 0 && !isOrderCompleted) {
    router.push(`/store/${storeSlug}/cart`);
  }
}, [items.length, router, storeSlug, isOrderCompleted]);
```

## Post-Merge Validation

### Task 7.1: TypeScript Validation
**Description**: Verify all types are correct with no compilation errors.
**Expected Outcome**: `npm run type-check` passes with 0 errors.
**Dependencies**: Tasks 3-6 complete
**Status**: ⬜ Not Started

**Commands**:
```bash
npm run type-check
```

**Expected Output**: "Found 0 errors"

### Task 7.2: ESLint Validation
**Description**: Verify code quality with no errors (warnings acceptable).
**Expected Outcome**: `npm run lint` passes with 0 errors.
**Dependencies**: Task 7.1
**Status**: ⬜ Not Started

**Commands**:
```bash
npm run lint
```

**Expected Output**: No errors (known warnings acceptable)

### Task 7.3: Production Build
**Description**: Verify project builds successfully.
**Expected Outcome**: `npm run build` completes without errors.
**Dependencies**: Task 7.2
**Status**: ⬜ Not Started

**Commands**:
```bash
npm run build
```

**Expected Output**: Build success message

### Task 7.4: Dev Server Start
**Description**: Verify dev server starts without errors.
**Expected Outcome**: Server accessible at localhost:3000.
**Dependencies**: Task 7.3
**Status**: ⬜ Not Started

**Commands**:
```bash
npm run dev
```

**Expected Output**: "Ready in Xms" message

## Manual Testing

### Task 8.1: Test Checkout Without Coupon
**Description**: Complete a test order without applying a coupon.
**Expected Outcome**: Order created, redirect to success page, correct total.
**Dependencies**: Task 7.4
**Status**: ⬜ Not Started

**Test Steps**:
1. Add product to cart
2. Navigate to checkout
3. Fill in all required fields
4. Select delivery location
5. Submit order
6. Verify success page shows order numberand total matches cart total

### Task 8.2: Test Checkout With Valid Coupon
**Description**: Complete a test order with a valid coupon code.
**Expected Outcome**: Discount applied correctly, final total reduced.
**Dependencies**: Task 7.4
**Status**: ⬜ Not Started

**Test Steps**:
1. Add product to cart
2. Navigate to checkout
3. Enter valid coupon code (e.g., "SAVE20")
4. Click Apply button
5. Verify discount shown in summary
6. Verify total calculation is correct
7. Submit order
8. Verify success page shows discounted total

### Task 8.3: Test Checkout With Invalid Coupon
**Description**: Attempt to apply an invalid coupon code.
**Expected Outcome**: Error toast shown, order not submitted, cart preserved.
**Dependencies**: Task 7.4
**Status**: ⬜ Not Started

**Test Steps**:
1. Add product to cart
2. Navigate to checkout
3. Enter invalid coupon code (e.g., "INVALID")
4. Click Apply button
5. Verify error toast shows "Invalid coupon code"
6. Verify cart items still present
7. Verify can submit order without coupon

### Task 8.4: Test Pathao Address Selection
**Description**: Verify Pathao city/zone/area selectors work correctly.
**Expected Outcome**: Cascading dropdowns load and selections persist.
**Dependencies**: Task 7.4
**Status**: ⬜ Not Started

**Test Steps**:
1. Navigate to checkout
2. Verify city dropdown loads cities
3. Select a city
4. Verify zone dropdown loads zones for selected city
5. Select a zone
6. Verify area dropdown loads areas for selected zone
7. Submit order with Pathao location selected

### Task 8.5: Test Empty Cart Redirect (After Order)
**Description**: Verify user is not redirected to cart after successful order.
**Expected Outcome**: Success page loads, no redirect to cart.
**Dependencies**: Task 7.4
**Status**: ⬜ Not Started

**Test Steps**:
1. Complete an order successfully
2. Verify redirect to success page
3. Verify cart is empty
4. Verify no automatic redirect to cart page
5. Verify success page displays order details

## Commit & Push

### Task 9.1: Stage Resolved Files
**Description**: Add all resolved conflict files to git staging.
**Expected Outcome**: All 4 conflict files staged for commit.
**Dependencies**: Task 8.5
**Status**: ⬜ Not Started

**Commands**:
```bash
git add proxy.ts
git add src/app/api/store/[slug]/orders/route.ts
git add src/app/api/shipping/pathao/cities/route.ts
git add src/app/store/[slug]/checkout/page.tsx
```

### Task 9.2: Complete Merge Commit
**Description**: Commit the merged changes with descriptive message.
**Expected Outcome**: Merge commit created on susmoycupon branch.
**Dependencies**: Task 9.1
**Status**: ⬜ Not Started

**Commands**:
```bash
git commit -m "Merge main into susmoycupon: Resolve conflicts for coupon feature

- Use main's proxy.ts (middleware refactor for Next.js 16)
- Preserve coupon validation logic from susmoycupon
- Merge checkout page: coupon UI + isOrderCompleted fix
- Allow guest Pathao cities access for checkout UX
- Use simple order number generation with DB constraint

Conflicts resolved:
- middleware.ts → Deleted (use proxy.ts from main)
- orders/route.ts → Merged discount validation + main's generation
- pathao/cities/route.ts → Use HEAD's guest access + security docs
- checkout/page.tsx → Combined coupon feature + redirect fix

Validated:
- TypeScript compilation: 0 errors
- ESLint: 0 errors
- Build: Success
- Manual tests: All checkout flows verified"
```

### Task 9.3: Push to Remote
**Description**: Push merged branch to origin.
**Expected Outcome**: Remote susmoycupon branch updated with merge commit.
**Dependencies**: Task 9.2
**Status**: ⬜ Not Started

**Commands**:
```bash
git push origin susmoycupon
```

## Post-Merge Documentation

### Task 10.1: Update PR Description
**Description**: Update PR 211 description with merge notes.
**Expected Outcome**: PR description reflects merge with main and lists resolved conflicts.
**Dependencies**: Task 9.3
**Status**: ⬜ Not Started

**PR Update Template**:
```markdown
## Merge Status
✅ Merged with main branch (commit SHA: <commit>)

### Conflicts Resolved
1. **middleware.ts** → Used main's proxy.ts (Next.js 16 convention)
2. **orders/route.ts** → Merged discount validation + clean generation logic
3. **pathao/cities/route.ts** → Guest access for checkout + security docs
4. **checkout/page.tsx** → Combined coupon UI + redirect fix

### Validation
- ✅ TypeScript: 0 errors
- ✅ ESLint: 0 errors  
- ✅ Build: Success
- ✅ Manual tests: All checkout flows verified
```

### Task 10.2: Update Repository Memory
**Description**: Save merge resolution details to long-term memory.
**Expected Outcome**: Memory contains merge strategy for future reference.
**Dependencies**: Task 9.3
**Status**: ⬜ Not Started

**Memory Content**: Document merge decisions for future PRs with similar conflicts.

## Rollback Plan (If Needed)

### Task 11.1: Revert Merge (Emergency Only)
**Description**: Restore susmoycupon to pre-merge state if critical issues found.
**Expected Outcome**: Branch reverted to susmoycupon-pre-merge-backup state.
**Prerequisites**: Critical bug found after merge

**Commands**:
```bash
git reset --hard susmoycupon-pre-merge-backup
git push origin susmoycupon --force
```

**When to use**: Only if merge introduces breaking bugs not caught in testing.

---

## Task Summary
- **Total Tasks**: 39
- **High Priority** (Must Complete): Tasks 1-9 (24 tasks)
- **Medium Priority** (Recommended): Task 10 (2 tasks)
- **Emergency Only**: Task 11 (1 task)

## Estimated Timeline
- Pre-merge: 5 minutes
- Conflict Resolution: 45 minutes
- Validation: 20 minutes
- Manual Testing: 30 minutes
- Commit & Documentation: 10 minutes
- **Total**: ~110 minutes (1 hour 50 minutes)
