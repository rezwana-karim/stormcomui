# Invoice Button Verification Steps

## ✅ Dev Server Restarted
The dev server has been restarted with the latest changes.

## 🔍 Step-by-Step Verification

### Step 1: Clear Browser Cache (CRITICAL!)
Before testing, you MUST clear your browser cache:

**Chrome/Edge:**
1. Press `Ctrl + Shift + Delete`
2. Select "Cached images and files"
3. Click "Clear data"

**OR do a Hard Refresh:**
- Press `Ctrl + Shift + R` (Windows)
- Or `Ctrl + F5`

### Step 2: Navigate to Orders Page
1. Open: http://localhost:3000/dashboard/orders
2. Wait for page to fully load

### Step 3: Select a Store
Look at the top of the page for **Store Selector** dropdown:
```
┌─────────────────────────┐
│ Store: [Select...  ▼]  │ ← Click here first
└─────────────────────────┘
```
**IMPORTANT:** You MUST select a store to see orders!

### Step 4: Look for the Invoice Button
After selecting a store, look at the rightmost column "Actions":

```
Orders Table
┌─────────────────────────────────────────────────────────────────┐
│ Order #     │ Date       │ Total    │ Status  │ Actions         │
├─────────────────────────────────────────────────────────────────┤
│ ORD-001     │ Jan 23     │ $99.99   │ Paid    │ [Invoice] [⋮]   │ ← HERE!
│ ORD-002     │ Jan 22     │ $49.99   │ Pending │ [Invoice] [⋮]   │ ← HERE!
└─────────────────────────────────────────────────────────────────┘
                                                    ↑        ↑
                                          NEW BUTTON!    Menu
```

## What You Should See

### If Store Selected & Orders Exist:
✅ Each order row has a visible **[Invoice]** button
✅ Button shows icon 📄 and text "Invoice"
✅ Button is in the Actions column (far right)
✅ Hint text at top: "💡 Invoice buttons are in each order row"

### If No Store Selected:
📦 Empty state message:
> "Please select a store to view orders and download invoices"

### If Store Selected But No Orders:
Empty table with message about no orders

## Still Can't See It?

### Check These:
1. ✅ **Browser cache cleared?** (Ctrl + Shift + R)
2. ✅ **Store selected?** (dropdown at top)
3. ✅ **Orders exist in database?** (check with Prisma Studio)
4. ✅ **Using correct URL?** (http://localhost:3000/dashboard/orders)
5. ✅ **Logged in?** (should redirect to login if not)

### Open Browser DevTools:
Press `F12` and check:

**Console Tab:**
- Look for any errors (red text)
- Share screenshot if you see errors

**Elements Tab:**
1. Click the inspector tool (top-left of DevTools)
2. Hover over the Actions column in the table
3. Look for `<button>` with "Invoice" text
4. If you find it: Button exists but might be hidden by CSS
5. If NOT found: Component didn't render

### Check Component Rendering:
In DevTools Console, run:
```javascript
// Check if OrdersTable rendered
document.querySelector('[data-testid="orders-table"]')

// Check for Invoice buttons
document.querySelectorAll('button').forEach(btn => {
  if (btn.textContent.includes('Invoice')) {
    console.log('Found Invoice button:', btn);
  }
});
```

## Database Check

If still no orders showing, check database:

```bash
# Open Prisma Studio
npx prisma studio

# Check:
# 1. "Order" table - are there orders?
# 2. Do orders have storeId matching your selected store?
# 3. Are orders for your organization?
```

## Expected Button Code

The button code is at line 678-686 in `src/components/orders-table.tsx`:

```tsx
<Button
  variant="outline"
  size="sm"
  onClick={() => handleDownloadInvoice(order.id, order.orderNumber)}
  disabled={downloadingInvoiceId === order.id}
  className="h-8"
>
  <FileText className="h-4 w-4 mr-2" />
  {downloadingInvoiceId === order.id ? 'Downloading...' : 'Invoice'}
</Button>
```

## Next Actions

1. **Hard refresh browser** (Ctrl + Shift + R)
2. **Navigate to orders page**
3. **Select a store**
4. **Look in Actions column** (far right)

If you still don't see it, please:
- 📸 Take a screenshot of the orders page
- 📸 Take a screenshot of browser DevTools Console
- 📋 Share what you see in the Actions column

## Quick Test
Run this in your browser console on the orders page:
```javascript
console.log('Testing invoice button presence...');
const buttons = Array.from(document.querySelectorAll('button'));
const invoiceButtons = buttons.filter(btn => 
  btn.textContent?.includes('Invoice') && 
  !btn.textContent?.includes('Download Invoice')
);
console.log(`Found ${invoiceButtons.length} Invoice buttons`);
if (invoiceButtons.length > 0) {
  console.log('✅ Invoice buttons ARE on the page!');
  console.log('First button:', invoiceButtons[0]);
} else {
  console.log('❌ No Invoice buttons found');
  console.log('All buttons:', buttons.map(b => b.textContent));
}
```

This will tell us if the button is rendering but perhaps styled in a way that makes it hard to see.
