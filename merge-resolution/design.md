# Design: PR 211 Merge Conflict Resolution

## Architecture Overview
This merge resolution combines two parallel feature branches:
- **susmoycupon**: Adds end-to-end coupon functionality (creation, validation, checkout integration)
- **main**: Contains middleware refactoring, test improvements, and bug fixes

## Conflict Resolution Strategy

### 1. Middleware / Proxy (middleware.ts)

**Decision**: Accept main branch's changes entirely.

**Rationale**:
- main renamed middleware.ts → proxy.ts (Next.js 16 convention)
- main added Edge Runtime compatible logging (NODE_ENV guards)
- main has production-tested middleware.ts fixes (PR #216)
- susmoycupon changes are identical in logic, only export syntax differs

**Technical Approach**:
```bash
# Use main's version (proxy.ts)
git checkout --ours proxy.ts  # If proxy.ts exists in main
# OR delete middleware.ts from merge if main renamed it
git rm middleware.ts
```

**Data Flow**: No change to routing logic. All requests go through same flow.

### 2. Pathao Cities API (src/app/api/shipping/pathao/cities/route.ts)

**Decision**: Use susmoycupon's auth relaxation with additional security comment.

**Rationale**:
- Guest checkout needs access to cities for address selection
- Coupon validation at checkout requires city information
- organizationId-based access is safe when rate-limited
- Authenticated users still require membership checks

**Technical Approach**:
```typescript
// HEAD (susmoycupon) logic:
if (organizationId) {
  // Allow unauthenticated access for guest checkout
  // Security: Protected by rate limiting (10 req/min anonymous)
  if (isAuthenticated) {
    // Still verify membership for authenticated users
    const membership = await prisma.membership.findFirst({
      where: { userId: session.user.id, organizationId },
    });
    if (!membership && !isSuperAdmin) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
  }
  pathaoService = await getPathaoService(organizationId);
}
```

**Security Considerations**:
- Rate limiting at `withRateLimit` middleware level
- Empty cities array returned if Pathao not enabled (no data leakage)
- PII not exposed in city/zone/area data
- API is read-only (no write operations)

### 3. Order Creation API (src/app/api/store/[slug]/orders/route.ts)

**Decision**: Use main's simpler order number generation, preserve HEAD's discount validation.

**Rationale**:
- main's single-generation + database constraint is more idiomatic
- Retry loop adds complexity without significant benefit
- Database unique constraint catches all duplicates reliably
- HEAD's discount validation is core to coupon feature

**Technical Approach**:
```typescript
// Use main's generation (no retry loop)
const orderNumber = generateOrderNumber();

// Preserve HEAD's discount validation
let discountAmount = 0;
if (validatedData.discountCode) {
  const discountResult = await discountService.applyCode(
    store.id,
    validatedData.discountCode,
    validatedData.subtotal,
    validatedData.shippingAmount,
    validatedData.customer.email
  );

  if (!discountResult.valid) {
    return NextResponse.json(
      { error: 'Invalid discount code', details: discountResult.error },
      { status: 400 }
    );
  }

  discountAmount = discountResult.discountAmount;
}

// Use main's transaction structure with HEAD's discount fields
const order = await prisma.order.create({
  data: {
    // ... existing fields
    discountAmount: discountAmount,  // Server-validated
    discountCode: validatedData.discountCode?.trim().toUpperCase() ?? null,
  },
});
```

**Error Handling**:
- main's 409 Conflict for duplicate order numbers (database constraint)
- HEAD's 400 Bad Request for invalid discount codes
- Both use structured error responses with details

### 4. Checkout Page (src/app/store/[slug]/checkout/page.tsx)

**Decision**: Merge both feature sets (coupon UI + redirect fix).

**Rationale**:
- HEAD's coupon feature is the primary goal of PR 211
- main's isOrderCompleted fix prevents a real bug
- Both features are independent and compatible
- storeData needs both organizationId (Pathao) and id (coupon validation)

**Component State Design**:
```typescript
// Merged state
const [isProcessing, setIsProcessing] = useState(false);
const [isOrderCompleted, setIsOrderCompleted] = useState(false);  // From main
const [storeData, setStoreData] = useState<{
  organizationId: string;  // For Pathao
  id: string;              // For coupon validation
} | null>(null);
const [pathaoAddress, setPathaoAddress] = useState({ /* ... */ });

// From HEAD (susmoycupon)
const [couponCode, setCouponCode] = useState('');
const [appliedCoupon, setAppliedCoupon] = useState<{
  code: string;
  name: string;
  discount: number;
} | null>(null);
const [isCouponValidating, setIsCouponValidating] = useState(false);
```

**UI Structure**:
```
Checkout Page
├── Contact Information (Step 1)
├── Delivery Location (Step 2)
├── Shipping Address (Step 3)
│   └── Pathao Address Selector
├── Billing Address (Step 3b, conditional)
├── Payment Method (Step 4)
└── Order Summary (Sidebar)
    ├── Cart Items
    ├── Coupon Code Input          ← From HEAD
    │   ├── Apply Button
    │   └── Applied Coupon Display
    ├── Price Breakdown
    │   ├── Subtotal
    │   ├── Courier Charge
    │   └── Discount                ← From HEAD
    ├── Total
    └── Complete Order Button
```

**API Integration**:
```typescript
// Fetch store data with both fields
useEffect(() => {
  const fetchStoreData = async () => {
    const response = await fetch(`/api/store/${storeSlug}`);
    if (response.ok) {
      const data = await response.json();
      setStoreData({
        organizationId: data.store.organizationId,
        id: data.store.id,  // Added for coupon validation
      });
    }
  };
  fetchStoreData();
}, [storeSlug]);

// Coupon validation handler
const handleApplyCoupon = async () => {
  if (!storeData?.id) {
    toast.error('Store information not loaded');
    return;
  }

  const response = await fetch('/api/coupons/validate', {
    method: 'POST',
    body: JSON.stringify({
      code: couponCode.toUpperCase(),
      storeId: storeData.id,
      cartTotal: subtotal,
      productIds: items.map(item => item.productId),
    }),
  });

  if (response.ok) {
    const result = await response.json();
    setAppliedCoupon({
      code: result.code,
      name: result.name,
      discount: result.discount,
    });
    toast.success(`Coupon applied! You saved ৳${result.discount.toFixed(2)}`);
  } else {
    toast.error('Invalid coupon code');
  }
};

// Order submission (merged logic)
const onSubmit = async (data: CheckoutFormData) => {
  setIsProcessing(true);

  try {
    const requestPayload = {
      // ... customer, addresses, items
      discountAmount: appliedCoupon?.discount || 0,
      discountCode: appliedCoupon?.code,
      totalAmount: total,  // Already includes discount deduction
    };

    const response = await fetch(`/api/store/${storeSlug}/orders`, {
      method: 'POST',
      body: JSON.stringify(requestPayload),
    });

    if (!response.ok) {
      const errorData = await response.json();
      // Use main's cleaner error handling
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

    // Clear cart
    clearCart();

    // Redirect to success page
    const orderId = result.order?.id || result.id;
    const orderNumber = result.order?.orderNumber;
    router.push(`/store/${storeSlug}/checkout/success?orderId=${orderId}&orderNumber=${orderNumber}`);
  } catch (error) {
    toast.error('Checkout failed', { description: error.message });
  } finally {
    setIsProcessing(false);
  }
};
```

**Empty Cart Protection**:
```typescript
// From main: Only redirect if cart is empty AND order wasn't just completed
useEffect(() => {
  if (items.length === 0 && !isOrderCompleted) {
    router.push(`/store/${storeSlug}/cart`);
  }
}, [items.length, router, storeSlug, isOrderCompleted]);
```

## Data Models

### Type Definitions
```typescript
// Checkout form schema (combined)
const checkoutSchema = z.object({
  // ... existing fields
  discountCode: z.string().optional(),  // From HEAD
});

// Store data type
interface StoreData {
  organizationId: string;  // For Pathao API
  id: string;              // For coupon validation API
}

// Applied coupon type
interface AppliedCoupon {
  code: string;
  name: string;
  discount: number;
}
```

## Interface Contracts

### API Endpoints (No Changes)
- `/api/coupons/validate` - Already exists in susmoycupon
- `/api/store/:storeSlug/orders` - Enhanced with discount fields
- `/api/shipping/pathao/cities` - Auth relaxation for guest access

## Error Handling Matrix

| Error Type | Condition | HTTP Status | Response | User Feedback |
|------------|-----------|-------------|----------|---------------|
| Invalid coupon | Code not found or expired | 400 | `{error, details}` | Toast: "Invalid coupon code" |
| Coupon validation failure | Server error during validation | 500 | `{error, details}` | Toast: "Failed to validate coupon" |
| Order creation failure | Validation or inventory error | 400/409/500 | `{error, details}` | Toast with specific error message |
| Missing store data | Store not found | 404 | `{error}` | Toast: "Store not found" |
| Guest access denied | Protected route without auth | 401 | `{error}` | Redirect to login |

## Testing Strategy

### Unit Testing Approach (Manual - No Test Suite)
- TypeScript compilation (catches type errors)
- ESLint validation (catches code quality issues)
- Build process (catches import/export errors)

### Manual Validation Checklist
1. **Checkout without coupon**: Order created successfully, correct total
2. **Checkout with valid coupon**: Discount applied, final total correct
3. **Checkout with invalid coupon**: Error shown, order not created
4. **Pathao address selection**: Cities load, zones load, areas load
5. **Order completion redirect**: Success page shows correct order number
6. **Empty cart redirect**: Checkout redirects to cart if no items

## Performance Considerations
- Coupon validation adds one API call to checkout (cached on apply)
- Pathao cities API allows guest access (reduces auth overhead)
- Order number generation is single-attempt (no retry overhead)

## Security Review
- ✅ Rate limiting on all public endpoints
- ✅ Input validation with Zod schemas
- ✅ SQL injection prevented (Prisma ORM + parameterized queries)
- ✅ XSS prevented (React's automatic escaping)
- ✅ CSRF not applicable (cookie-based auth, API is read-only for guests)
- ⚠️ Guest Pathao cities access: Acceptable trade-off for UX (data is public city names)

## Rollback Plan
If merge causes critical issues:
1. `git revert <merge-commit-sha>`
2. Push revert to susmoycupon branch
3. Re-analyze conflict resolution
4. Attempt merge again with adjusted strategy
