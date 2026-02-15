# Vercel Deployment Guide for codestormhub.live
**Platform**: Next.js 16 Multi-Tenant SaaS E-Commerce  
**Date**: 2026-02-15  
**Status**: Production Ready  
**Vercel Plan**: Hobby (Free Tier)

## Pre-Deployment Checklist

### ✅ Code Quality
- [x] TypeScript: 0 errors
- [x] ESLint: 0 errors (2 expected warnings from React Compiler - safe to ignore)
- [x] Build: Successful
- [x] Security fixes applied (XSS, postMessage, session tokens)

### ✅ Configuration Files
- [x] `next.config.ts`: Production optimized (primary configuration)
- [x] `vercel.json`: Platform-specific settings (caching only)
- [x] `.env.example`: Updated with production template
- [x] Security headers configured in `next.config.ts`
- [x] Compression enabled
- [x] Image optimization configured

**Note on Configuration**:
- Security headers are configured in `next.config.ts` for portability across platforms
- `vercel.json` contains only Vercel-specific settings (caching, regions, function limits)
- This avoids duplication and ensures single source of truth for security configuration

## Vercel Deployment Steps

### Step 1: Connect Repository to Vercel

1. **Login to Vercel**: https://vercel.com
2. **Import Project**:
   - Click "Add New..." → "Project"
   - Select "Import Git Repository"
   - Choose `CodeStorm-Hub/stormcomui`
   - Select branch: `copilot/implement-theme-editor-enhancements` (or `main` after merge)

3. **Configure Project**:
   - Framework Preset: Next.js (auto-detected)
   - Root Directory: `./` (default)
   - Build Command: `npm run vercel-build` (configured in vercel.json)
   - Output Directory: `.next` (default)
   - Install Command: `npm install` (default)

### Important: Hobby Plan Constraints

This deployment is configured for **Vercel Hobby (Free) Plan** with the following constraints:

#### Region Configuration
- **Single Region Only**: Hobby plan limited to one region
- **Configured Region**: `iad1` (US East - Virginia)
- **Note**: Multi-region deployment requires Pro/Enterprise plan
- If you need a different region, update `vercel.json`: `"regions": "sfo1"` (US West) or `"fra1"` (Europe)

#### Function Configuration
- **Memory**: Fixed at 2 GB (1 vCPU) - cannot be customized on Hobby plan
- **Note**: `memory` setting removed from `vercel.json` (only configurable in dashboard on Pro/Enterprise)
- **Max Duration**: 60 seconds (configured, default is 10s on Hobby)
- **Invocations**: 100GB-hours/month included (approx 200k invocations at 2GB memory)

#### Build & Deployment Limits
- **Build Time**: 45 minutes max
- **Build Concurrency**: 1 concurrent build at a time
- **Bandwidth**: 100 GB/month included
- **Source Files**: 64 MB compressed limit

#### Upgrade Considerations
If you need any of these features, consider upgrading to Pro plan:
- Multiple regions for better global performance
- Configurable function memory (up to 4 GB)
- Increased invocation limits
- Multiple concurrent builds
- Team collaboration features

### Step 2: Configure Environment Variables

Navigate to Project Settings → Environment Variables. Add all variables below:

#### Critical Production Variables (Must Set)

```bash
# Database (from Prisma Cloud)
DATABASE_URL=postgres://[REPLACE_WITH_PRODUCTION_DATABASE_URL]
POSTGRES_URL=postgres://[REPLACE_WITH_PRODUCTION_DATABASE_URL]
PRISMA_DATABASE_URL=prisma+postgres://accelerate.prisma-data.net/?api_key=[YOUR_ACCELERATE_API_KEY]

# NextAuth (CRITICAL - Must match production domain)
NEXTAUTH_SECRET=[GENERATE_WITH: openssl rand -base64 32]
NEXTAUTH_URL=https://codestormhub.live

# Email Service (Resend)
EMAIL_FROM=noreply@codestormhub.live
RESEND_API_KEY=[YOUR_RESEND_PRODUCTION_API_KEY]

# Payment Gateway (SSLCommerz Production)
SSLCOMMERZ_STORE_ID=[YOUR_PRODUCTION_STORE_ID]
SSLCOMMERZ_STORE_PASSWORD=[YOUR_PRODUCTION_PASSWORD]
SSLCOMMERZ_IS_SANDBOX=false
SSLCOMMERZ_SESSION_API=https://securepay.sslcommerz.com/gwprocess/v4/api.php
SSLCOMMERZ_VALIDATION_API=https://securepay.sslcommerz.com/validator/api/validationserverAPI.php
```

#### Optional Variables (Recommended)

```bash
# Error Tracking (Sentry)
NEXT_PUBLIC_SENTRY_DSN=[YOUR_SENTRY_DSN]
SENTRY_AUTH_TOKEN=[YOUR_SENTRY_AUTH_TOKEN]

# Analytics
NEXT_PUBLIC_GA_MEASUREMENT_ID=[YOUR_GA_ID]

# Rate Limiting (Upstash Redis)
UPSTASH_REDIS_REST_URL=[YOUR_UPSTASH_URL]
UPSTASH_REDIS_REST_TOKEN=[YOUR_UPSTASH_TOKEN]
```

### Step 3: Configure Domain

1. **Add Custom Domain**:
   - Go to Project Settings → Domains
   - Add `codestormhub.live`
   - Add `www.codestormhub.live` (will auto-redirect to non-www)
   - Add wildcard: `*.codestormhub.live` (for store subdomains)

2. **Configure DNS** (in your domain registrar):
   ```
   A     @              76.76.21.21
   CNAME www            cname.vercel-dns.com
   CNAME *              cname.vercel-dns.com
   ```

3. **Wait for DNS Propagation**: Usually 5-15 minutes
4. **Verify SSL**: Vercel auto-issues SSL certificates

### Step 4: Database Migration

Before first deployment, ensure database is migrated:

```bash
# Option 1: Migrate via Vercel CLI locally
vercel env pull .env.production
npx prisma migrate deploy --schema=prisma/schema.prisma

# Option 2: Migrations run automatically in vercel-build script
# (Already configured in package.json)
```

### Step 5: Deploy

1. **First Deployment**:
   - Click "Deploy" in Vercel dashboard
   - Wait for build to complete (~2-5 minutes)
   - Vercel will run: `npm install → prisma generate → prisma migrate deploy → next build`

2. **Monitor Build**:
   - Watch build logs for any errors
   - Check for successful Prisma migration
   - Verify build completes successfully

3. **Verify Deployment**:
   - Visit `https://codestormhub.live`
   - Test authentication (login/signup)
   - Test store creation
   - Test Theme Editor
   - Verify subdomain routing works

### Step 6: Post-Deployment Verification

#### Health Checks
- [ ] Homepage loads
- [ ] Authentication works (magic link)
- [ ] Dashboard accessible
- [ ] Store creation works
- [ ] Subdomain routing works (`{slug}.codestormhub.live`)
- [ ] Theme Editor loads and functions
- [ ] Payment gateway configured
- [ ] Email sending works

#### Performance Checks
- [ ] Lighthouse score > 90
- [ ] Core Web Vitals pass
- [ ] API response times < 500ms
- [ ] Image optimization working
- [ ] Caching headers correct

#### Security Checks
- [ ] HTTPS enabled (SSL certificate active)
- [ ] Security headers present (check browser dev tools)
- [ ] No exposed secrets in client bundle
- [ ] CORS configured correctly
- [ ] CSP headers working

## Continuous Deployment

### Automatic Deployments
Vercel automatically deploys on:
- **Production**: Pushes to `main` branch
- **Preview**: Pull requests and feature branches

### Deployment Protection
Configure in Project Settings → Deployments:
- [ ] Enable "Require Approval for Production Deployments"
- [ ] Enable "Automatically Deploy Branches"
- [ ] Configure "Preview Branch Prefix" (optional)

## Monitoring & Alerts

### Vercel Analytics
- **Enabled by default** for all deployments
- View: Project → Analytics tab
- Tracks Web Vitals, pageviews, errors

### Log Monitoring
- **Runtime Logs**: Project → Logs tab
- **Build Logs**: Each deployment page
- **Error Logs**: Automatically captured

### Recommended External Tools
1. **Sentry**: Error tracking and performance monitoring
   - Set `NEXT_PUBLIC_SENTRY_DSN` environment variable
   - Integrate via `@sentry/nextjs`

2. **Upstash**: Rate limiting and caching
   - Set Redis environment variables
   - Integrate in middleware for rate limiting

3. **LogRocket/FullStory**: Session replay (optional)

## Rollback Procedure

If issues occur after deployment:

1. **Immediate Rollback**:
   - Go to Project → Deployments
   - Find the last working deployment
   - Click "..." → "Promote to Production"
   - Confirms rollback within seconds

2. **Database Rollback** (if needed):
   - Restore from Prisma Cloud backup
   - Or restore from your own backup
   - Re-deploy previous working version

3. **Post-Rollback**:
   - Investigate root cause
   - Fix issue in development
   - Test thoroughly
   - Re-deploy with fix

## Environment-Specific Configuration

### Development
- Domain: `localhost:3000`
- Database: Development database
- Email: Console logging (no actual emails)
- Payments: Sandbox mode

### Preview (Vercel Preview Deployments)
- Domain: `[branch]-stormcom-[hash].vercel.app`
- Database: Staging database (separate from production)
- Email: Test email account
- Payments: Sandbox mode

### Production
- Domain: `codestormhub.live`
- Database: Production database (Prisma Accelerate)
- Email: Resend production
- Payments: Live mode (SSLCommerz production)

## Troubleshooting

### Build Failures

**"Prisma Client not found"**
```bash
# Ensure prisma:generate runs in vercel-build
# Already configured in package.json:
"vercel-build": "npm run prisma:generate && npm run prisma:migrate:deploy && next build"
```

**"Environment variable not found"**
- Check Project Settings → Environment Variables
- Ensure variable is set for "Production" environment
- Re-deploy after adding variables

**"TypeScript errors during build"**
- We bypass TS errors during build (`ignoreBuildErrors: true`)
- Run `npm run type-check` locally to catch errors before deploy
- Fix errors in code, commit, and push

### Runtime Errors

**"Database connection failed"**
- Verify `DATABASE_URL` and `PRISMA_DATABASE_URL` are correct
- Check Prisma Accelerate status
- Verify database is accessible from Vercel
- Check connection string format

**"NextAuth authentication not working"**
- Verify `NEXTAUTH_URL` matches production domain exactly
- Check `NEXTAUTH_SECRET` is set (32+ characters)
- Ensure magic link emails are being sent (check Resend logs)

**"Store subdomain not routing"**
- Verify wildcard DNS record: `CNAME * cname.vercel-dns.com`
- Check middleware.ts subdomain routing logic
- Ensure store exists in database with correct slug

### Performance Issues

**"Slow page loads"**
- Check Vercel Analytics for bottlenecks
- Review API response times in Logs
- Optimize database queries (add indexes)
- Implement caching strategy
- Check image optimization settings

**"High memory usage"**
- Review serverless function logs
- Check for memory leaks in API routes
- Optimize large data fetches
- Implement pagination

## Maintenance

### Regular Tasks

**Weekly**:
- [ ] Review error logs in Vercel
- [ ] Check Web Vitals trends
- [ ] Monitor API usage and quotas
- [ ] Review security alerts

**Monthly**:
- [ ] Update dependencies (`npm update`)
- [ ] Review and rotate secrets
- [ ] Analyze performance metrics
- [ ] Review and optimize costs

**Quarterly**:
- [ ] Security audit
- [ ] Load testing
- [ ] Disaster recovery drill
- [ ] Documentation review

## Cost Optimization

### Vercel Usage Monitoring
- Monitor: Project → Usage tab
- Track: Bandwidth, Build time, Function executions
- Alerts: Set up usage alerts in Settings

### Optimization Tips
1. **Reduce Build Time**:
   - Use Turbopack (already enabled)
   - Optimize dependencies
   - Use build caching

2. **Reduce Bandwidth**:
   - Optimize images (already configured)
   - Enable compression (already enabled)
   - Implement proper caching headers

3. **Reduce Function Execution Time**:
   - Optimize database queries
   - Implement caching (Redis/Vercel KV)
   - Use edge functions for simple operations

## Support & Resources

- **Vercel Documentation**: https://vercel.com/docs
- **Next.js 16 Documentation**: https://nextjs.org/docs
- **Vercel Support**: support@vercel.com
- **Community**: https://github.com/vercel/next.js/discussions

## Emergency Contacts

- **Platform Owner**: [Your contact]
- **Database Admin**: [Prisma Cloud support]
- **Payment Gateway**: [SSLCommerz support]
- **Email Service**: [Resend support]

## Success Criteria

Deployment is successful when:
- ✅ All health checks pass
- ✅ Authentication works end-to-end
- ✅ Theme Editor fully functional
- ✅ Store creation and subdomain routing work
- ✅ Payment processing works (in sandbox, then production)
- ✅ Lighthouse score > 90
- ✅ Core Web Vitals pass
- ✅ No critical errors in logs (first 24 hours)
- ✅ Load time < 2 seconds (homepage)
- ✅ API response time < 500ms (p95)

## Conclusion

This guide ensures a smooth, secure, and optimized deployment of StormCom to Vercel production environment at `codestormhub.live`. Follow each step carefully, verify at each stage, and monitor closely post-deployment.

For any issues, refer to the Troubleshooting section or contact the team.

**Production Launch Date**: TBD  
**Last Updated**: 2026-02-15
