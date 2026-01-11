# ERP & POS API Documentation

**Version**: 1.0  
**Last Updated**: 2026-01-11  
**Status**: Phase 3 Implementation  

## Overview

This document provides comprehensive documentation for the RESTful API endpoints for the Pharmaceutical ERP and Point of Sale (POS) system integrated into StormCom.

**Base URL**: `/api/erp` and `/api/pos`  
**Authentication**: Required for all endpoints (NextAuth session)  
**Authorization**: RBAC via permissions middleware  
**Multi-Tenancy**: All requests scoped to user's organization

---

## Authentication

All API endpoints require authentication via NextAuth session. Include session cookie or JWT token in requests.

### Session Headers
```http
Cookie: next-auth.session-token=<token>
```

### Required Permissions
- **products:read** - Read items/products
- **products:create** - Create items/products
- **products:update** - Update items/products
- **products:delete** - Delete/discontinue items
- **inventory:read** - Read inventory data
- **inventory:create** - Create inventory transactions
- **inventory:update** - Update inventory
- **inventory:post** - Post inventory transactions
- **inventory:approve** - Approve inventory adjustments
- **orders:read** - Read orders
- **orders:create** - Create orders
- **orders:update** - Update orders
- **pos:read** - Read POS data
- **pos:create** - Create POS transactions
- **pos:update** - Update POS data

---

## API Endpoints

### Master Data APIs

#### Items

##### GET /api/erp/items
List pharmaceutical items with pagination and filtering.

**Query Parameters:**
- `page` (number, default: 1) - Page number
- `perPage` (number, default: 10, max: 100) - Items per page
- `search` (string) - Search by name, SKU, or barcode
- `status` (enum: ACTIVE, INACTIVE, DISCONTINUED) - Filter by status
- `categoryId` (string) - Filter by category
- `supplierId` (string) - Filter by supplier
- `isControlledSubstance` (boolean) - Filter controlled substances
- `storageCondition` (enum) - Filter by storage requirements

**Response:**
```json
{
  "data": [
    {
      "id": "cm5abc123",
      "sku": "PARA-500-TAB",
      "name": "Paracetamol 500mg Tablet",
      "genericName": "Paracetamol",
      "brandName": "Tylenol",
      "dosageForm": "Tablet",
      "strength": "500mg",
      "packSize": "10",
      "uom": "Tablet",
      "storageCondition": "ROOM_TEMP",
      "isControlledSubstance": false,
      "status": "ACTIVE",
      "reorderPoint": 100,
      "reorderQuantity": 500
    }
  ],
  "meta": {
    "total": 250,
    "page": 1,
    "limit": 10,
    "totalPages": 25
  }
}
```

##### POST /api/erp/items
Create a new pharmaceutical item.

**Request Body:**
```json
{
  "sku": "AMOX-500-CAP",
  "name": "Amoxicillin 500mg Capsule",
  "genericName": "Amoxicillin",
  "dosageForm": "Capsule",
  "strength": "500mg",
  "packSize": "20",
  "uom": "Capsule",
  "storageCondition": "ROOM_TEMP",
  "shelfLifeDays": 730,
  "minShelfLifeDays": 180,
  "reorderPoint": 200,
  "reorderQuantity": 1000,
  "unitCost": 0.50,
  "sellingPrice": 1.25
}
```

**Response:** `201 Created`
```json
{
  "id": "cm5xyz789",
  "sku": "AMOX-500-CAP",
  "name": "Amoxicillin 500mg Capsule",
  "createdAt": "2026-01-11T10:30:00Z"
}
```

##### GET /api/erp/items/[id]
Get item details by ID.

**Response:** `200 OK` - Item object

##### PUT /api/erp/items/[id]
Update an existing item.

**Request Body:** Partial item object

**Response:** `200 OK` - Updated item object

##### DELETE /api/erp/items/[id]
Soft delete (discontinue) an item.

**Response:** `200 OK`
```json
{
  "message": "Item discontinued successfully",
  "item": { ... }
}
```

---

### Procurement APIs

#### Purchase Orders

##### GET /api/erp/procurement/purchase-orders
List purchase orders with filtering.

**Query Parameters:**
- `page`, `perPage` - Pagination
- `status` (enum: DRAFT, SUBMITTED, APPROVED, PARTIAL, CLOSED, CANCELLED)
- `supplierId` - Filter by supplier
- `startDate`, `endDate` - Date range

**Response:** Paginated list of purchase orders

##### POST /api/erp/procurement/purchase-orders
Create a new purchase order.

**Request Body:**
```json
{
  "supplierId": "cm5sup001",
  "orderDate": "2026-01-11T00:00:00Z",
  "expectedDate": "2026-01-18T00:00:00Z",
  "notes": "Monthly stock replenishment",
  "lines": [
    {
      "itemId": "cm5item001",
      "quantity": 1000,
      "unitPrice": 0.45
    },
    {
      "itemId": "cm5item002",
      "quantity": 500,
      "unitPrice": 1.20
    }
  ]
}
```

**Response:** `201 Created` - PO object with auto-generated PO number

##### POST /api/erp/procurement/purchase-orders/[id]/approve
Approve a purchase order (requires `inventory:approve` permission).

**Response:** `200 OK` - Updated PO with APPROVED status

#### Goods Receipt Notes (GRN)

##### POST /api/erp/procurement/grn
Create a goods receipt note.

**Request Body:**
```json
{
  "purchaseOrderId": "cm5po001",
  "receiveDate": "2026-01-12T14:30:00Z",
  "warehouseId": "cm5wh001",
  "notes": "All items in good condition",
  "lines": [
    {
      "poLineId": "cm5pol001",
      "itemId": "cm5item001",
      "lotNumber": "LOT2026001",
      "expiryDate": "2027-12-31T00:00:00Z",
      "manufactureDate": "2026-01-05T00:00:00Z",
      "quantityReceived": 1000,
      "unitCost": 0.45,
      "locationId": "cm5loc001",
      "status": "QUARANTINE"
    }
  ]
}
```

**Response:** `201 Created` - GRN object with DRAFT status

##### POST /api/erp/procurement/grn/[id]/post
Post GRN to inventory ledger and create GL journal.

**Response:** `200 OK`
```json
{
  "message": "GRN posted successfully",
  "grn": { ... },
  "journal": {
    "journalNumber": "GRN-001-2026",
    "lines": [
      {
        "account": "Inventory Asset",
        "debit": 450.00,
        "credit": 0
      },
      {
        "account": "GR/IR Clearing",
        "debit": 0,
        "credit": 450.00
      }
    ]
  }
}
```

---

### Sales APIs

#### Sales Orders

##### GET /api/erp/sales/sales-orders
List sales orders with filtering.

**Query Parameters:**
- `page`, `perPage` - Pagination
- `status` (enum: DRAFT, CONFIRMED, ALLOCATED, SHIPPED, INVOICED, CLOSED, CANCELLED)
- `customerId` - Filter by customer

##### POST /api/erp/sales/sales-orders
Create a new sales order.

**Request Body:**
```json
{
  "customerId": "cm5cust001",
  "orderDate": "2026-01-11T00:00:00Z",
  "requestedDate": "2026-01-15T00:00:00Z",
  "minShelfLifeDays": 180,
  "notes": "Urgent order",
  "lines": [
    {
      "itemId": "cm5item001",
      "quantity": 500,
      "unitPrice": 1.25
    }
  ]
}
```

**Response:** `201 Created` - SO object with DRAFT status

##### POST /api/erp/sales/sales-orders/[id]/allocate
Allocate stock using FEFO (First-Expire-First-Out) logic.

**Request Body:**
```json
{
  "warehouseId": "cm5wh001"
}
```

**Response:** `200 OK`
```json
{
  "message": "Stock allocated successfully",
  "allocations": [
    {
      "soLineId": "cm5sol001",
      "lotId": "cm5lot001",
      "lotNumber": "LOT2026001",
      "quantity": 300,
      "expiryDate": "2027-06-30T00:00:00Z"
    },
    {
      "soLineId": "cm5sol001",
      "lotId": "cm5lot002",
      "lotNumber": "LOT2026002",
      "quantity": 200,
      "expiryDate": "2027-08-15T00:00:00Z"
    }
  ]
}
```

---

### Inventory APIs

#### Stock on Hand

##### GET /api/erp/inventory/stock
Query current stock balances (uses materialized view for performance).

**Query Parameters:**
- `itemId` - Filter by item
- `lotId` - Filter by lot
- `warehouseId` - Filter by warehouse
- `locationId` - Filter by location
- `status` (enum: QUARANTINE, RELEASED, REJECTED, etc.)

**Response:**
```json
{
  "data": [
    {
      "itemId": "cm5item001",
      "itemName": "Paracetamol 500mg",
      "lotId": "cm5lot001",
      "lotNumber": "LOT2026001",
      "warehouseId": "cm5wh001",
      "warehouseName": "Main Warehouse",
      "locationId": "cm5loc001",
      "status": "RELEASED",
      "quantity": 5000,
      "expiryDate": "2027-12-31T00:00:00Z",
      "lastUpdated": "2026-01-11T10:00:00Z"
    }
  ],
  "count": 1
}
```

#### Inventory Ledger

##### GET /api/erp/inventory/ledger
Query inventory transaction history (append-only ledger).

**Query Parameters:**
- `page`, `perPage` - Pagination
- `itemId` - Filter by item
- `lotId` - Filter by lot
- `warehouseId` - Filter by warehouse
- `transactionType` (enum: RECEIPT, ISSUE, TRANSFER, ADJUSTMENT, etc.)
- `sourceType` - Filter by source document type (PO, GRN, SHIPMENT, etc.)
- `sourceId` - Filter by source document ID
- `startDate`, `endDate` - Date range

**Response:** Paginated list of ledger entries

---

### POS APIs

#### Shifts

##### GET /api/pos/shifts
Get current open shift for cashier.

**Query Parameters:**
- `storeId` (required) - Store ID

**Response:** Current shift object or null

##### POST /api/pos/shifts
Open a new cashier shift.

**Request Body:**
```json
{
  "storeId": "cm5store001",
  "warehouseId": "cm5wh001",
  "openingCash": 500.00
}
```

**Response:** `201 Created` - Shift object

##### POST /api/pos/shifts/[id]/close
Close a cashier shift with reconciliation.

**Request Body:**
```json
{
  "closingCash": 1245.50,
  "notes": "End of day shift"
}
```

**Response:** `200 OK`
```json
{
  "message": "Shift closed successfully",
  "expectedCash": 1250.00,
  "actualCash": 1245.50,
  "variance": -4.50,
  "transactionCount": 25
}
```

#### Register

##### POST /api/pos/register/sale
Process a POS sale transaction.

**Request Body:**
```json
{
  "storeId": "cm5store001",
  "shiftId": "cm5shift001",
  "customerId": "cm5cust001",
  "prescriptionId": "cm5rx001",
  "items": [
    {
      "itemId": "cm5item001",
      "lotId": "cm5lot001",
      "quantity": 2,
      "unitPrice": 1.25,
      "discountAmount": 0.10
    }
  ],
  "paymentMethod": "CASH",
  "paymentAmount": 2.50
}
```

**Response:** `201 Created`
```json
{
  "message": "Sale processed successfully",
  "transaction": {
    "id": "cm5trans001",
    "transactionNumber": "POS-SH001-1736589600000",
    "subtotal": 2.50,
    "taxAmount": 0.25,
    "discountAmount": 0.10,
    "totalAmount": 2.65,
    "paymentMethod": "CASH",
    "status": "COMPLETED"
  }
}
```

---

### Reports APIs

#### Near-Expiry Report

##### GET /api/erp/reports/near-expiry
Get items expiring within specified days.

**Query Parameters:**
- `days` (number, default: 30) - Days until expiry
- `warehouseId` - Optional warehouse filter

**Response:**
```json
{
  "cutoffDays": 30,
  "cutoffDate": "2026-02-10T00:00:00Z",
  "items": [
    {
      "item_id": "cm5item001",
      "item_name": "Paracetamol 500mg",
      "sku": "PARA-500-TAB",
      "lot_id": "cm5lot001",
      "lotNumber": "LOT2025012",
      "expiryDate": "2026-02-05T00:00:00Z",
      "days_remaining": 25,
      "quantity": 500,
      "warehouseId": "cm5wh001",
      "warehouse_name": "Main Warehouse"
    }
  ],
  "count": 1
}
```

---

## Error Responses

All endpoints return consistent error responses:

```json
{
  "error": "Error message describing what went wrong"
}
```

**HTTP Status Codes:**
- `400 Bad Request` - Invalid input or validation error
- `401 Unauthorized` - Missing or invalid authentication
- `403 Forbidden` - Insufficient permissions
- `404 Not Found` - Resource not found
- `500 Internal Server Error` - Server error

---

## Validation

All POST/PUT endpoints use Zod schemas for input validation. Validation errors return detailed messages:

```json
{
  "error": "Validation error: sku must be at least 1 characters, unitPrice must be a positive number"
}
```

---

## Multi-Tenancy

All requests are automatically scoped to the authenticated user's organization. Cross-tenant access is prevented at the middleware level.

**Security:**
- Organization ID is extracted from session, not from request body
- All database queries include `WHERE organizationId = ?`
- Attempts to access other organizations' data return 404

---

## Pagination

List endpoints support cursor-based pagination:

**Request:**
```
GET /api/erp/items?page=2&perPage=20
```

**Response:**
```json
{
  "data": [...],
  "meta": {
    "total": 250,
    "page": 2,
    "limit": 20,
    "totalPages": 13
  }
}
```

---

## RBAC Permissions

| Permission | Granted To | Description |
|-----------|-----------|-------------|
| `products:read` | All staff | View items/products |
| `products:create` | Managers, Admins | Create new items |
| `products:update` | Managers, Admins | Update items |
| `products:delete` | Admins only | Discontinue items |
| `inventory:read` | All staff | View inventory data |
| `inventory:create` | Warehouse staff, Managers | Create transactions |
| `inventory:update` | Warehouse staff, Managers | Update inventory |
| `inventory:post` | Managers, Admins | Post transactions to GL |
| `inventory:approve` | Managers, Admins | Approve adjustments |
| `orders:read` | All staff | View orders |
| `orders:create` | Sales staff, Managers | Create orders |
| `orders:update` | Sales staff, Managers | Update orders |
| `pos:read` | Cashiers, Pharmacists | View POS data |
| `pos:create` | Cashiers, Pharmacists | Process sales |
| `pos:update` | Pharmacists, Managers | Update POS data (void, etc.) |

---

## Next Steps

**Remaining Endpoints to Implement:**
- Suppliers API (CRUD + approval)
- Warehouses & Locations API
- Chart of Accounts API
- Lots API (status changes, QA approval)
- Adjustments API (with approval workflow)
- Transfers API (inter-warehouse)
- Shipments API (posting with GL + AR)
- Returns API (QA disposition)
- GL Journals API
- AP/AR API (invoices, payments, aging)
- Bank Reconciliation API
- Prescriptions API
- Transaction void/reprint API
- Additional reports (quarantine, batch trace, financial)

**Documentation Enhancements:**
- OpenAPI/Swagger specification
- Postman collection
- Integration test examples
- Client SDK examples

---

**For Support**: See implementation plan in `docs/pharma-erp/PHARMA_ERP_POS_IMPLEMENTATION_PLAN.md`

**Version History:**
- v1.0 (2026-01-11) - Initial API documentation with core endpoints
