# Phase 4 UI Implementation Guide

## Quick Reference for Implementing Remaining Screens

This guide shows how to use the created patterns to rapidly build the remaining 54 screens.

---

## Pattern Usage Examples

### 1. Using ListPage Pattern

**For any list view (Items, Suppliers, POs, etc.)**:

```typescript
// Example: src/app/(erp)/erp/master-data/suppliers/page.tsx
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ListPage } from "@/app/(erp)/erp/components/patterns/list-page";
import { IconEdit, IconTrash } from "@tabler/icons-react";

export default async function SuppliersPage() {
  const session = await getServerSession(authOptions);
  
  // Fetch data from API or service
  const suppliers = []; // TODO: Fetch from /api/erp/suppliers
  
  return (
    <ListPage
      title="Suppliers"
      description="Manage supplier master data"
      data={suppliers}
      columns={[
        { key: "code", label: "Supplier Code", sortable: true },
        { key: "name", label: "Name", sortable: true },
        { 
          key: "approvalStatus", 
          label: "Status",
          render: (item) => (
            <span className={`badge ${item.approvalStatus === 'APPROVED' ? 'success' : 'warning'}`}>
              {item.approvalStatus}
            </span>
          )
        },
      ]}
      filters={[
        {
          key: "status",
          label: "Status",
          type: "select",
          options: [
            { label: "All", value: "" },
            { label: "Approved", value: "APPROVED" },
            { label: "Pending", value: "PENDING" },
          ],
        },
      ]}
      actions={[
        {
          label: "Edit",
          icon: IconEdit,
          onClick: (item) => router.push(`/erp/master-data/suppliers/${item.id}`),
        },
        {
          label: "Delete",
          icon: IconTrash,
          variant: "destructive",
          onClick: async (item) => {
            if (confirm("Delete supplier?")) {
              // await deleteSupplier(item.id);
            }
          },
        },
      ]}
      bulkActions={[
        {
          label: "Export Selected",
          onClick: (items) => {
            // Export logic
          },
        },
      ]}
      createHref="/erp/master-data/suppliers/new"
      createLabel="New Supplier"
      totalCount={suppliers.length}
      pageSize={20}
      currentPage={1}
    />
  );
}
```

### 2. Using DetailPage Pattern (To Be Created)

**For any form view (Create/Edit)**:

```typescript
// Example: src/app/(erp)/erp/master-data/suppliers/[id]/page.tsx
import { DetailPage } from "@/app/(erp)/erp/components/patterns/detail-page";

export default async function SupplierDetailPage({ params }: { params: { id: string } }) {
  const supplier = {}; // TODO: Fetch from API
  
  return (
    <DetailPage
      title={params.id === "new" ? "New Supplier" : "Edit Supplier"}
      fields={[
        { name: "code", label: "Supplier Code", type: "text", required: true },
        { name: "name", label: "Name", type: "text", required: true },
        { name: "approvalStatus", label: "Status", type: "select", options: [...] },
      ]}
      defaultValues={supplier}
      onSubmit={async (data) => {
        // await saveSupplier(data);
      }}
      onCancel={() => router.back()}
    />
  );
}
```

### 3. Using ApprovalWorkflow Pattern (To Be Created)

**For approval queues (Lot Release, Adjustments, etc.)**:

```typescript
// Example: src/app/(erp)/erp/inventory/quarantine/page.tsx
import { ApprovalWorkflow } from "@/app/(erp)/erp/components/patterns/approval-workflow";

export default async function QuarantinePage() {
  const pendingLots = []; // TODO: Fetch lots with status QUARANTINE
  
  return (
    <ApprovalWorkflow
      title="Quarantine Queue"
      items={pendingLots}
      columns={[
        { key: "lotNumber", label: "Lot Number" },
        { key: "item.name", label: "Item" },
        { key: "expiryDate", label: "Expiry Date" },
      ]}
      onApprove={async (lot) => {
        // await approveLotRelease(lot.id);
      }}
      onReject={async (lot, reason) => {
        // await rejectLot(lot.id, reason);
      }}
      requireComment={true}
    />
  );
}
```

---

## Screen Implementation Checklist

For each new screen, follow this checklist:

### Step 1: Determine Pattern
- [ ] List view? → Use ListPage
- [ ] Form view? → Use DetailPage
- [ ] Approval queue? → Use ApprovalWorkflow
- [ ] Tree + detail? → Use MasterDetail

### Step 2: Create Page File
```bash
# Example for Warehouses list
touch src/app/(erp)/erp/master-data/warehouses/page.tsx
```

### Step 3: Implement Server Component
```typescript
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ListPage } from "../../components/patterns/list-page";

export default async function WarehousesPage() {
  const session = await getServerSession(authOptions);
  
  // Multi-tenancy: Filter by organizationId
  const organizationId = session?.user?.organizationId;
  
  // Fetch data
  const warehouses = []; // TODO: Call API or service
  
  return (
    <ListPage
      title="Warehouses"
      // ... configure pattern props
    />
  );
}
```

### Step 4: Add Metadata
```typescript
export const metadata = {
  title: "Warehouses",
  description: "Manage warehouse locations",
};
```

### Step 5: Connect to API/Service
```typescript
// Option A: Direct service call (Server Component)
import { WarehouseService } from "@/lib/services/erp/warehouse.service";

const warehouseService = new WarehouseService();
const warehouses = await warehouseService.getAll(organizationId);

// Option B: Fetch from API route
const response = await fetch(`/api/erp/warehouses?organizationId=${organizationId}`, {
  headers: { "Content-Type": "application/json" },
});
const warehouses = await response.json();
```

### Step 6: Handle Mutations (Client Component)
```typescript
"use client"

import { useRouter } from "next/navigation";
import { toast } from "sonner";

const handleDelete = async (id: string) => {
  try {
    const response = await fetch(`/api/erp/warehouses/${id}`, {
      method: "DELETE",
    });
    
    if (!response.ok) throw new Error("Delete failed");
    
    toast.success("Warehouse deleted");
    router.refresh(); // Revalidate server component
  } catch (error) {
    toast.error("Failed to delete warehouse");
  }
};
```

---

## API Endpoint Template

For each missing API endpoint, use this template:

```typescript
// Example: src/app/api/erp/warehouses/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { WarehouseService } from "@/lib/services/erp/warehouse.service";
import { z } from "zod";

// GET /api/erp/warehouses
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const organizationId = session.user.organizationId;
    const warehouseService = new WarehouseService();
    const warehouses = await warehouseService.getAll(organizationId);

    return NextResponse.json(warehouses);
  } catch (error) {
    console.error("[API] GET /api/erp/warehouses error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST /api/erp/warehouses
const createWarehouseSchema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
  address: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const data = createWarehouseSchema.parse(body);

    const warehouseService = new WarehouseService();
    const warehouse = await warehouseService.create({
      ...data,
      organizationId: session.user.organizationId,
    });

    return NextResponse.json(warehouse, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.errors },
        { status: 400 }
      );
    }
    
    console.error("[API] POST /api/erp/warehouses error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
```

---

## Module-by-Module Implementation Order

### Priority 1: Master Data (Foundation)
1. Items List/Create/Edit (reuse existing API)
2. Suppliers List/Create/Edit + APIs
3. Warehouses List/Create + APIs
4. Locations Tree Browser + APIs
5. Chart of Accounts Tree + APIs

**Est. Time**: 8 hours

### Priority 2: Procurement (Critical Path)
1. Purchase Orders List/Create/Approval (APIs exist)
2. GRN Create/Post (APIs exist)
3. Supplier Bills List/Create/Match + APIs

**Est. Time**: 6 hours

### Priority 3: Inventory (Core Operations)
1. Stock On Hand (API exists)
2. Lot Management + APIs
3. Quarantine Queue + APIs
4. Adjustments + APIs
5. Transfers + APIs

**Est. Time**: 10 hours

### Priority 4: Sales (Revenue)
1. Sales Orders (APIs exist)
2. FEFO Allocations (API exists)
3. Shipments + APIs
4. Returns + APIs

**Est. Time**: 8 hours

### Priority 5: Accounting (Compliance)
1. GL Journals + APIs
2. AP + APIs
3. AR + APIs
4. Bank Reconciliation + APIs

**Est. Time**: 10 hours

### Priority 6: POS (Retail)
1. Register (API exists)
2. Prescriptions + APIs
3. Shifts (APIs exist)
4. Transactions + APIs

**Est. Time**: 8 hours

### Priority 7: Supporting Features
1. Approvals Dashboard + APIs
2. Reports + APIs

**Est. Time**: 4 hours

---

## Testing Checklist (Per Screen)

- [ ] Page loads without errors
- [ ] Data displays correctly
- [ ] Search/filter works
- [ ] Pagination works
- [ ] Create/Edit saves data
- [ ] Delete removes data
- [ ] Multi-tenancy enforced (cannot see other org data)
- [ ] RBAC enforced (actions hidden based on role)
- [ ] Mobile responsive
- [ ] Keyboard accessible (tab navigation works)
- [ ] Screen reader compatible (aria labels present)
- [ ] Error messages are user-friendly

---

## Common Pitfalls to Avoid

1. **Missing organizationId Filter**
   ```typescript
   // ❌ BAD: No tenant filter
   const items = await prisma.erpItem.findMany();
   
   // ✅ GOOD: Filtered by tenant
   const items = await prisma.erpItem.findMany({
     where: { organizationId },
   });
   ```

2. **Forgetting to Revalidate**
   ```typescript
   // ❌ BAD: Data doesn't refresh after mutation
   router.push("/erp/items");
   
   // ✅ GOOD: Revalidate server component
   router.push("/erp/items");
   router.refresh();
   ```

3. **Not Handling Errors**
   ```typescript
   // ❌ BAD: Silent failure
   await fetch("/api/erp/items");
   
   // ✅ GOOD: Show user feedback
   try {
     const res = await fetch("/api/erp/items");
     if (!res.ok) throw new Error("Failed");
     toast.success("Success!");
   } catch (error) {
     toast.error("Failed to save item");
   }
   ```

---

## Next Steps

1. **Complete Patterns**: Finish DetailPage, ApprovalWorkflow, MasterDetail, ErrorBoundary
2. **Add shadcn Components**: Combobox, Command, TreeView
3. **Build Master Data**: Use patterns to create 10 screens rapidly
4. **Test End-to-End**: PO → GRN → Post workflow
5. **Iterate**: Apply learnings to remaining modules

**Estimated to complete all 55 screens**: 50-60 hours with patterns in place.
