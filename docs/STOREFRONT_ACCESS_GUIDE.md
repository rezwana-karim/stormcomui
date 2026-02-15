# 🏪 Storefront Access Guide

## How to View Your Store

Your StormCom multi-tenant platform has **2 ways** to access storefronts:

### 1. Path-Based URLs (Easiest - Works Immediately) ✅

No configuration needed! Just open in your browser:

```
http://localhost:3000/store/{store-slug}
```

**Available Stores**:
- **Acme Store**: http://localhost:3000/store/acme-store
- **Demo Store**: http://localhost:3000/store/demo-store

### 2. Subdomain URLs (Production-Like) 🌐

More professional URLs, but requires hosts file configuration:

```
http://{subdomain}.localhost:3000
```

**Available Stores**:
- **Acme Store**: http://acme.localhost:3000
- **Demo Store**: http://demo.localhost:3000

#### Setup Subdomain Access (Windows)

1. **Open hosts file as Administrator**:
   ```powershell
   notepad C:\Windows\System32\drivers\etc\hosts
   ```

2. **Add these lines**:
   ```
   127.0.0.1 acme.localhost
   127.0.0.1 demo.localhost
   ```

3. **Save and close** (you may need to restart your browser)

4. **Test**: Open http://acme.localhost:3000 in your browser

---

## 🚀 Quick Start

### Step 1: Start Dev Server
```bash
npm run dev
```

Wait for: `✓ Ready on http://localhost:3000`

### Step 2: Open Storefront

Choose your preferred URL:
- **Path-based**: http://localhost:3000/store/acme-store
- **Subdomain**: http://acme.localhost:3000 (after hosts setup)

### Step 3: Browse the Store

You'll see:
- 🏠 **Homepage**: Store landing page with featured products
- 📦 **Products Page**: Browse all products with filters
- 🔍 **Product Details**: Click any product for details, add to cart
- 🛒 **Shopping Cart**: View cart, update quantities
- 💳 **Checkout**: Complete purchase with SSLCommerz (test mode)
- ✅ **Order Confirmation**: View order details after payment

---

## 🗺️ Storefront Pages Structure

```
/store/{slug}                          → Store homepage
/store/{slug}/products                 → All products listing
/store/{slug}/products/{product-slug}  → Product detail page
/store/{slug}/categories               → Categories listing
/store/{slug}/categories/{cat-slug}    → Category products
/store/{slug}/cart                     → Shopping cart
/store/{slug}/checkout                 → Checkout page
/store/{slug}/checkout/success         → Order success page
```

**Example URLs**:
```
http://localhost:3000/store/acme-store
http://localhost:3000/store/acme-store/products
http://localhost:3000/store/acme-store/products/wireless-headphones
http://localhost:3000/store/acme-store/cart
http://localhost:3000/store/acme-store/checkout
```

---

## 🎨 Storefront Features

### For Customers (No Login Required)

✅ Browse products by category and brand  
✅ Search products  
✅ View product details with images and descriptions  
✅ Add products to cart  
✅ Update cart quantities  
✅ Proceed to checkout  
✅ Make test payments with SSLCommerz sandbox  
✅ View order confirmation  

### Payment Testing

**SSLCommerz Sandbox Mode** is enabled. Use test credentials:

**Test Cards**:
```
Visa: 4111 1111 1111 1111
Mastercard: 5555 5555 5555 4444
Amex: 3782 822463 10005

Expiry: Any future date
CVV: Any 3 digits
```

More test cards: https://developer.sslcommerz.com/doc/v4/#test-card-numbers

---

## 🛠️ Admin Dashboard vs Storefront

### Admin Dashboard (Management)
- URL: http://localhost:3000/dashboard
- Login required: superadmin@example.com / SuperAdmin123!@#
- Manage: Products, Orders, Customers, Stores, Settings
- Multi-store management with store selector

### Storefront (Customer View)
- URL: http://localhost:3000/store/{slug}
- No login required (for browsing)
- Customer-facing shopping experience
- Single store per URL

---

## 📋 Current Stores in Database

Run this command to list all stores:
```bash
node list-stores.mjs
```

**Current Stores**:

1. **Acme Store**
   - Slug: `acme-store`
   - Subdomain: `acme`
   - Status: ✅ Active
   - Path URL: http://localhost:3000/store/acme-store
   - Subdomain URL: http://acme.localhost:3000

2. **Demo Store**
   - Slug: `demo-store`
   - Subdomain: `demo`
   - Status: ✅ Active
   - Path URL: http://localhost:3000/store/demo-store
   - Subdomain URL: http://demo.localhost:3000

---

## 🐛 Troubleshooting

### Store Shows 404 or "Store Not Found"

**Check**:
1. Dev server is running: `npm run dev`
2. Store exists in database: `node list-stores.mjs`
3. URL is correct (check slug spelling)
4. For subdomain: hosts file is configured correctly

### Subdomain Not Working

**Solutions**:
1. Clear browser cache (Ctrl+Shift+Delete)
2. Try different browser (Chrome, Edge, Firefox)
3. Verify hosts file entry:
   ```
   127.0.0.1 acme.localhost
   ```
4. Restart browser after hosts file change
5. Use path-based URL as fallback: `/store/acme-store`

### Products Not Showing

**Check**:
1. Login to admin: http://localhost:3000/dashboard
2. Navigate to Products page
3. Ensure products exist for that store
4. Verify products are not soft-deleted

### Checkout Not Working

**Common Issues**:
- Cart is empty → Add products first
- SSLCommerz not configured → Check .env.local has SSLCOMMERZ_STORE_ID and STORE_PASSWORD
- Payment gateway in sandbox mode → Use test card numbers

---

## 🔧 Creating New Stores

### Via Admin Panel

1. Login: http://localhost:3000/admin
2. Navigate to "Stores" section
3. Click "Create Store"
4. Fill in:
   - Store Name (e.g., "My New Store")
   - Slug (e.g., "my-new-store")
   - Subdomain (optional, e.g., "mynew")
   - Organization (select from dropdown)
5. Click "Create"
6. Access storefront:
   - Path: http://localhost:3000/store/my-new-store
   - Subdomain: http://mynew.localhost:3000 (after hosts setup)

### Via API

```bash
POST /api/admin/stores
{
  "name": "My New Store",
  "slug": "my-new-store",
  "subdomain": "mynew",
  "organizationId": "org-id-here",
  "email": "contact@mynewstore.com"
}
```

---

## 📱 Testing on Mobile/Other Devices

### Same Network Access

1. Find your PC's local IP:
   ```powershell
   ipconfig
   ```
   Look for "IPv4 Address" (e.g., 192.168.1.100)

2. Update Next.js to listen on all interfaces:
   ```json
   // package.json
   "dev": "next dev -H 0.0.0.0"
   ```

3. Access from mobile:
   ```
   http://192.168.1.100:3000/store/acme-store
   ```

### Subdomain Testing

Subdomain routing won't work with IP addresses. Use path-based URLs or set up local DNS.

---

## 🌐 Production Deployment

### Custom Domains

In production, each store can have its own custom domain:

**Example**:
- Acme Store → https://acme-electronics.com
- Demo Store → https://demo-shop.com

**Setup**:
1. Configure DNS: Point domain to your server IP
2. Add domain to Store settings in admin panel
3. Configure SSL certificate (automatic with Vercel/Netlify)
4. Middleware automatically routes domain to correct store

### Environment Variables

Ensure these are set in production:

```env
# Base URLs
NEXTAUTH_URL=https://yourdomain.com
NEXTAUTH_SECRET=your-production-secret

# SSLCommerz (Production)
SSLCOMMERZ_STORE_ID=your-live-store-id
SSLCOMMERZ_STORE_PASSWORD=your-live-password
SSLCOMMERZ_ENDPOINT=https://securepay.sslcommerz.com

# Database
DATABASE_URL=your-production-database-url
```

---

## 📚 Related Documentation

- **Middleware Documentation**: `middleware.ts` (subdomain routing logic)
- **Storefront Components**: `src/app/store/[slug]/` (storefront pages)
- **Orders & Checkout**: `docs/ORDER_MANAGEMENT_IMPLEMENTATION.md`
- **Payment Integration**: `docs/PAYMENT_INTEGRATION_QUICK_START.md`
- **API Documentation**: `docs/API_DOCUMENTATION_INDEX.md`

---

## 🎯 Next Steps

1. **View Storefront**: Open http://localhost:3000/store/acme-store
2. **Add Products**: Login to admin and add products to your store
3. **Test Shopping Flow**: Add to cart → Checkout → Pay with test card
4. **Customize Store**: Configure branding, colors, logo in Store Settings
5. **View Orders**: Check admin dashboard for completed orders

---

**Need Help?**
- Check server console for errors
- Check browser console (F12) for client errors
- Review `docs/` folder for detailed documentation
- Run `node list-stores.mjs` to verify store configuration

**Happy Selling! 🚀**
