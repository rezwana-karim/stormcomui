# Multi-Tenant Local Development Setup Guide

Complete guide for testing subdomain and custom domain routing in local development environment.

## Table of Contents
- [Quick Start](#quick-start)
- [Subdomain Setup](#subdomain-setup)
- [Testing Multiple Stores](#testing-multiple-stores)
- [Browser Automation Testing](#browser-automation-testing)
- [Troubleshooting](#troubleshooting)
- [Production vs Development](#production-vs-development)

---

## Quick Start

### Prerequisites
- Node.js 20+
- PostgreSQL database
- Local development server running on port 3000

### Basic Setup (No Subdomain Testing)
```bash
# 1. Install dependencies
npm install

# 2. Set up environment variables
cp .env.example .env.local

# 3. Run database migrations
npm run prisma:migrate:dev

# 4. Seed database with test stores
npm run prisma:seed

# 5. Start development server
npm run dev
```

### Access Methods Without Subdomain Setup
- **Platform Dashboard**: http://localhost:3000
- **Store Direct Access**: http://localhost:3000/store/{slug}
- **Store Products**: http://localhost:3000/store/{slug}/products

**Example**:
```
http://localhost:3000/store/demo
http://localhost:3000/store/demo/products
```

---

## Subdomain Setup

To test full subdomain routing (e.g., `demo.localhost:3000`), you need to configure your hosts file.

### macOS / Linux

**1. Edit hosts file** (requires sudo):
```bash
sudo nano /etc/hosts
```

**2. Add subdomain entries**:
```
127.0.0.1 demo.localhost
127.0.0.1 vendor1.localhost
127.0.0.1 vendor2.localhost
127.0.0.1 test-store.localhost
```

**3. Save and exit** (Ctrl+X, then Y, then Enter)

**4. Verify configuration**:
```bash
ping demo.localhost
# Should respond from 127.0.0.1
```

### Windows

**1. Open Notepad as Administrator**:
- Press Windows key
- Type "Notepad"
- Right-click → Run as administrator

**2. Open hosts file**:
```
C:\Windows\System32\drivers\etc\hosts
```

**3. Add subdomain entries**:
```
127.0.0.1 demo.localhost
127.0.0.1 vendor1.localhost
127.0.0.1 vendor2.localhost
127.0.0.1 test-store.localhost
```

**4. Save file**

**5. Flush DNS cache** (Command Prompt as Administrator):
```cmd
ipconfig /flushdns
```

### Docker Users

If running in Docker, you may need to use your Docker host IP instead of 127.0.0.1:

```bash
# Find Docker host IP
docker inspect -f '{{range .NetworkSettings.Networks}}{{.Gateway}}{{end}}' <container_id>

# Add to hosts file
<docker_host_ip> demo.localhost
```

---

## Testing Multiple Stores

### 1. Create Test Stores in Database

Use Prisma Studio or run a seed script:

```bash
# Option 1: Use Prisma Studio
npx prisma studio

# Option 2: Run custom seed script
node scripts/create-test-stores.mjs
```

### 2. Configure Store Subdomains

Each store in the database should have:
- `subdomain`: Unique subdomain (e.g., "demo", "vendor1")
- `slug`: URL-safe identifier (e.g., "demo", "vendor-1")
- `customDomain`: Optional custom domain

**Example Store Configuration**:
```sql
INSERT INTO "Store" (
  id, name, slug, subdomain,
  "organizationId", "createdAt", "updatedAt"
)
VALUES (
  'store-demo-123',
  'Demo Store',
  'demo',
  'demo',
  'org-123',
  NOW(),
  NOW()
);
```

### 3. Access Stores via Subdomain

After hosts file configuration:

```
http://demo.localhost:3000              → Demo Store homepage
http://demo.localhost:3000/products     → Demo Store products
http://demo.localhost:3000/categories   → Demo Store categories
http://vendor1.localhost:3000           → Vendor 1 Store homepage
```

### 4. Verify Middleware Routing

Check browser console and terminal logs:

**Browser URL**: `http://demo.localhost:3000/products`  
**Internal Rewrite**: `/store/demo/products` (transparent to user)

**Terminal output**:
```
[middleware] Request: { hostname: 'demo.localhost:3000', pathname: '/products' }
[middleware] Rewriting to: /store/demo/products
```

---

## Browser Automation Testing

### Enable Subdomain Tests

Set environment variable to run subdomain-specific tests:

```bash
# .env.test or export in shell
export TEST_SUBDOMAIN_ROUTING=true

# Run tests
npm run test:e2e
```

### Run Specific Test Suite

```bash
# Run only multi-tenant tests
npx playwright test e2e/multi-tenant-routing.spec.ts

# Run with UI mode for debugging
npx playwright test e2e/multi-tenant-routing.spec.ts --ui

# Run specific test
npx playwright test e2e/multi-tenant-routing.spec.ts -g "should detect subdomain"
```

### Custom Domain Testing (Advanced)

For full custom domain testing, you need:

1. **Local DNS Server** (dnsmasq on macOS/Linux):
```bash
# macOS
brew install dnsmasq

# Configure wildcard DNS
echo 'address=/.test/127.0.0.1' > /usr/local/etc/dnsmasq.conf

# Start dnsmasq
sudo brew services start dnsmasq
```

2. **Update resolvers** (macOS):
```bash
sudo mkdir -p /etc/resolver
echo "nameserver 127.0.0.1" | sudo tee /etc/resolver/test
```

3. **Test custom domain**:
```bash
# Now any *.test domain resolves to localhost
curl http://mystore.test:3000
```

---

## Troubleshooting

### Issue: Subdomain not resolving

**Symptoms**: 
- Browser shows "This site can't be reached"
- `ping demo.localhost` fails

**Solutions**:
1. Verify hosts file entry exists
2. Flush DNS cache (see platform-specific commands above)
3. Try in incognito/private mode
4. Check no proxy/VPN is interfering
5. Restart browser

### Issue: 404 on subdomain

**Symptoms**:
- URL loads but shows "Store not found"
- Middleware logs show subdomain extracted

**Solutions**:
1. Verify store exists in database:
```sql
SELECT id, name, slug, subdomain FROM "Store" WHERE subdomain = 'demo';
```

2. Check store is not deleted:
```sql
SELECT id, name, "deletedAt" FROM "Store" WHERE subdomain = 'demo';
```

3. Clear middleware cache:
```bash
# Restart dev server
# Cache clears automatically on restart
```

### Issue: Middleware not running

**Symptoms**:
- No middleware logs in terminal
- Subdomain routes to 404

**Solutions**:
1. Check `middleware.ts` exists at project root
2. Verify export config:
```typescript
export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)"],
};
```

3. Restart development server
4. Check Next.js version (16.0.0+)

### Issue: Store data from wrong subdomain

**Symptoms**:
- Accessing store1 shows store2 data
- Cache not invalidating

**Solutions**:
1. Clear cache by restarting dev server
2. Check middleware cache TTL (default 10 minutes)
3. Verify store lookup API response
4. Check for subdomain typos in database

### Issue: Hosts file not working on macOS

**Solution**: macOS caches DNS aggressively
```bash
# Flush all DNS caches
sudo dscacheutil -flushcache
sudo killall -HUP mDNSResponder

# Verify
ping demo.localhost
```

### Issue: Port 3000 already in use

**Solution**:
```bash
# Find process using port 3000
lsof -i :3000

# Kill process
kill -9 <PID>

# Or use different port
PORT=3001 npm run dev

# Update hosts to include port
# 127.0.0.1 demo.localhost:3001
```

---

## Production vs Development

### Development (localhost)
```
Architecture:
- Root: localhost:3000
- Stores: {subdomain}.localhost:3000
- Hosts file required for subdomain testing
- Middleware logs verbose
```

### Staging (Vercel Preview)
```
Architecture:
- Root: app-hash.vercel.app
- Stores: Not recommended (use direct routes)
- Use /store/[slug] routes for testing
```

### Production (codestormhub.live)
```
Architecture:
- Root: codestormhub.live
- Stores: {subdomain}.codestormhub.live
- Custom domains: vendor.com → store via DNS
- DNS wildcard required (*.codestormhub.live)
- Middleware logs minimal
```

### Environment-Specific Configuration

**Development**:
```env
# .env.local
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

**Production**:
```env
# .env.production
NEXT_PUBLIC_APP_URL=https://codestormhub.live
```

### DNS Configuration (Production Only)

**Vercel DNS Setup**:
1. Add domain to Vercel project
2. Add DNS records:
```
Type  Name  Value
A     @     76.76.21.21
CNAME www   cname.vercel-dns.com
CNAME *     cname.vercel-dns.com  (wildcard for subdomains)
```

3. Enable SSL (automatic via Vercel)
4. Test:
```bash
curl -I https://demo.codestormhub.live
# Should return 200 OK
```

---

## Quick Reference

### Access Patterns

| Pattern | URL | Notes |
|---------|-----|-------|
| Platform dashboard | localhost:3000 | Admin area |
| Store via subdomain | demo.localhost:3000 | Requires hosts file |
| Store direct access | localhost:3000/store/demo | Always works |
| Store products | demo.localhost:3000/products | Subdomain routing |
| Store checkout | demo.localhost:3000/checkout | Subdomain routing |

### Common Commands

```bash
# Start development
npm run dev

# Run all tests
npm run test:e2e

# Run multi-tenant tests only
npx playwright test e2e/multi-tenant-routing.spec.ts

# Debug tests
npx playwright test --debug

# View test results
npx playwright show-report

# Check database
npx prisma studio

# View middleware logs
# Check terminal running npm run dev
```

### File Locations

```
/middleware.ts                      # Main routing logic
/src/lib/subdomain.ts              # Subdomain utilities
/src/app/api/stores/lookup/route.ts # Store lookup API
/src/app/store/[slug]/             # Store storefront pages
/e2e/multi-tenant-routing.spec.ts  # Test suite
/.copilot-tracking/vercel-deployment-guide.md # Production guide
```

---

## Additional Resources

- [Next.js Middleware Docs](https://nextjs.org/docs/app/building-your-application/routing/middleware)
- [Vercel Multi-Tenant Guide](https://vercel.com/guides/nextjs-multi-tenant-application)
- [Playwright Testing](https://playwright.dev/docs/intro)
- [Prisma Guides](https://www.prisma.io/docs)

---

## Need Help?

1. Check troubleshooting section above
2. Review middleware logs in terminal
3. Use browser DevTools Network tab
4. Check database with Prisma Studio
5. Review test failures with Playwright trace viewer

**Happy multi-tenant development!** 🚀
