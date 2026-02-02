# Abandoned Cart Recovery - Issue Analysis and Solution

## Issue Summary
**Problem:** Abandoned cart recovery is not working  
**Root Cause:** Email recovery service is not implemented; only Messenger recovery exists  
**Status:** Detection works ✅ | Recovery broken ❌

---

## What's Working ✅

1. **Cart Detection**: Carts are properly marked as ABANDONED
2. **Recovery Configuration**: VendorRecoveryConfig table exists and is configured
3. **Checkout Tracking**: Carts are marked with `CHECKOUT_INITIATED` status
4. **Abandonment Detection Cron**: `/api/cron/detect-abandoned` works correctly

## What's NOT Working ❌

1. **Email Recovery**: Enabled in config but **service not implemented**
2. **Recovery Messages**: Zero messages sent despite having abandoned carts
3. **Cron Job**: `/api/cron/send-recovery` runs but does nothing

---

## Technical Analysis

### Current Code State

**File:** `src/lib/services/cart/recovery-orchestrator.service.ts`  
**Lines 194-203:** Email recovery is commented out with TODO

```typescript
// TODO: Add email recovery channel
// if (config.enableEmail && cart.email) {
//   const result = await emailRecoveryService.sendRecoveryEmail(cart, sequenceNumber);
//   if (result.success) {
//     messagesSent++;
//     success = true;
//   }
// }
```

**What EXISTS:**
- ✅ `MessengerRecoveryService` - Fully implemented (770+ lines)
- ✅ `RecoveryOrchestrationService` - Coordinates all recovery channels
- ✅ `AbandonmentDetectionService` - Detects abandoned carts
- ✅ `RecoveryTokenService` - Generates secure recovery tokens

**What's MISSING:**
- ❌ `EmailRecoveryService` - Does not exist
- ❌ Email templates in database (messengerFirstTemplate exists, emailFirstTemplate empty)
- ❌ Email sending logic (Resend integration exists but not used for recovery)

---

## Solution Options

### Option 1: Implement Email Recovery (Recommended)

**Why Recommended:**
- More universal (every user has email)
- No third-party integrations required
- Already have Resend configured
- Users expect email for cart recovery

**Implementation Steps:**

1. **Create Email Recovery Service**
   - File: `src/lib/services/cart/email-recovery.service.ts`
   - Pattern: Follow `messenger-recovery.service.ts` structure
   - Use existing Resend client from `src/lib/resend.ts`

2. **Create Email Templates**
   - First reminder: Simple "You left items behind" message
   - Second reminder: Include discount code
   - Use React Email components (already in codebase)

3. **Update Recovery Orchestrator**
   - Uncomment email recovery lines (194-203)
   - Import and use new EmailRecoveryService

4. **Add Email Templates to Database**
   - Store in `VendorRecoveryConfig.emailFirstTemplate`
   - Store in `VendorRecoveryConfig.emailSecondTemplate`

**Estimated Effort:** 2-3 hours

---

### Option 2: Enable Messenger Recovery

**Requirements:**
- Facebook Page connected
- Facebook App configured
- Users must have `messengerPsid` field populated
- Messenger opt-in flow implemented

**Current State:**
- ✅ Messenger service fully implemented
- ❌ Messenger disabled in your config
- ❌ Test carts don't have `messengerPsid`

**To Enable:**
1. Update recovery config: `enableMessenger: true`
2. Add `messengerPsid` to cart data
3. Ensure Facebook integration is working

**Estimated Effort:** 1 hour (if Facebook already set up)

---

## Current Configuration

**Store ID:** `cmktft3xt000eka5kmwib7hkc`

**Settings:**
- Overall Enabled: ✅ YES
- Email Channel: ✅ Enabled (but not implemented)
- Messenger Channel: ❌ Disabled
- SMS Channel: ❌ Disabled

**Timing:**
- Abandonment delay: 11 minutes
- First reminder: 60 minutes after abandonment
- Second reminder: 1440 minutes (24 hours)

**Limits:**
- Max messages/day: 100
- Max messages/user: 2
- Max recovery attempts: 2

**Discount:**
- Enabled: ✅ YES
- Type: PERCENTAGE
- Value: 10%
- Expiry: 24 hours

---

## Why Recovery Appears "Not Working"

### Issue Timeline:

1. **You configured recovery** → Set `enableEmail: true`
2. **Created test carts** → 24 abandoned carts found
3. **Ran cleanup script** → `cleanup-test-carts.js --abandoned` deleted all 24 carts
4. **Now:** 0 abandoned carts + email service not implemented = no messages

### The Misconception:

**You thought:** Recovery is broken because messages aren't being sent  
**Reality:** Recovery orchestrator runs but:
- Email service doesn't exist (TODO in code)
- Messenger is disabled
- No abandoned carts to process (they were deleted)

---

## Immediate Action Required

### Quick Test (Without Implementation):

1. **Create test data:**
   ```bash
   node setup-test-recovery-data.js
   ```

2. **Temporarily enable Messenger:**
   - This won't actually send messages (no PSIDs)
   - But you'll see the orchestrator attempt to process

3. **Check logs:**
   - Recovery orchestrator will log "no messenger PSID" or similar

### Full Solution (Implement Email):

1. **See implementation guide below**
2. **Estimated time:** 2-3 hours
3. **Benefits:** Universal recovery system

---

## Email Recovery Implementation Guide

### Step 1: Create Email Service

Create `src/lib/services/cart/email-recovery.service.ts`:

```typescript
import { CartWithItems, VendorRecoverySettings } from './types';
import { recoveryTokenService } from './token.service';
import { resend } from '@/lib/resend';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';

export class EmailRecoveryService {
  async sendRecoveryEmail(
    cart: CartWithItems,
    sequenceNumber: number
  ): Promise<{ success: boolean; messagesSent: number }> {
    
    if (!cart.email) {
      logger.warn('Cart has no email address', { cartId: cart.id });
      return { success: false, messagesSent: 0 };
    }

    // Get recovery config
    const config = await prisma.vendorRecoveryConfig.findUnique({
      where: { storeId: cart.storeId }
    });

    if (!config || !config.enableEmail) {
      return { success: false, messagesSent: 0 };
    }

    // Generate recovery token
    const token = await recoveryTokenService.createToken({
      cartId: cart.id,
      storeId: cart.storeId,
      channel: 'EMAIL',
      expiresInHours: config.tokenExpiryHours,
    });

    // Build recovery URL
    const recoveryUrl = `${process.env.NEXTAUTH_URL}/recovery/restore?token=${token}`;

    // Create email content
    const subject = sequenceNumber === 1
      ? 'You left items in your cart'
      : `Complete your order and save ${config.discountValue}%!`;

    const htmlContent = this.buildEmailHtml(cart, config, sequenceNumber, recoveryUrl);

    // Send email via Resend
    try {
      const result = await resend.emails.send({
        from: process.env.EMAIL_FROM || 'noreply@example.com',
        to: cart.email,
        subject,
        html: htmlContent,
      });

      // Record message in database
      await prisma.recoveryMessage.create({
        data: {
          cartId: cart.id,
          storeId: cart.storeId,
          channel: 'EMAIL',
          sequenceNumber,
          status: 'SENT',
          recipientId: cart.email,
          tokenId: token,
        }
      });

      logger.info('Recovery email sent', {
        cartId: cart.id,
        email: cart.email,
        sequenceNumber,
        messageId: result.id,
      });

      return { success: true, messagesSent: 1 };
      
    } catch (error) {
      logger.error('Failed to send recovery email', {
        cartId: cart.id,
        email: cart.email,
        error,
      });
      
      return { success: false, messagesSent: 0 };
    }
  }

  private buildEmailHtml(
    cart: CartWithItems,
    config: VendorRecoverySettings,
    sequenceNumber: number,
    recoveryUrl: string
  ): string {
    // TODO: Use React Email templates for better formatting
    // For now, simple HTML
    
    const itemsList = cart.items
      .map(item => `<li>${item.productName} x ${item.quantity} - $${item.totalPrice}</li>`)
      .join('');

    const discountSection = sequenceNumber === 2 && config.enableDiscount
      ? `<p><strong>Special offer: Save ${config.discountValue}${config.discountType === 'PERCENTAGE' ? '%' : '$'} on your order!</strong></p>`
      : '';

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Your cart is waiting</title>
      </head>
      <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h1>You left items in your cart</h1>
        <p>We noticed you didn't complete your purchase. Your items are still waiting for you!</p>
        
        ${discountSection}
        
        <h2>Your Cart (Total: $${cart.totalAmount})</h2>
        <ul>
          ${itemsList}
        </ul>
        
        <p style="margin-top: 30px;">
          <a href="${recoveryUrl}" style="background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">
            Complete Your Order
          </a>
        </p>
        
        <p style="color: #666; font-size: 12px; margin-top: 30px;">
          This link will expire in ${config.tokenExpiryHours} hours.
        </p>
      </body>
      </html>
    `;
  }
}

export const emailRecoveryService = new EmailRecoveryService();
```

### Step 2: Update Recovery Orchestrator

In `src/lib/services/cart/recovery-orchestrator.service.ts`:

1. **Add import:**
```typescript
import { emailRecoveryService } from './email-recovery.service';
```

2. **Uncomment lines 194-203 and update:**
```typescript
// Email recovery channel
if (config.enableEmail && cart.email) {
  const result = await emailRecoveryService.sendRecoveryEmail(cart, sequenceNumber);
  if (result.success) {
    messagesSent += result.messagesSent;
    success = true;
  }
}
```

### Step 3: Update Index Export

In `src/lib/services/cart/index.ts`:

```typescript
export { EmailRecoveryService, emailRecoveryService } from './email-recovery.service';
```

### Step 4: Test

```bash
# Create test data
node setup-test-recovery-data.js

# Trigger recovery manually
node trigger-recovery-send.js

# Check results
node check-recovery-config.js
```

---

## Testing Checklist

- [ ] Test data created (5 abandoned carts)
- [ ] Recovery config enabled
- [ ] Email channel enabled
- [ ] Cron job runs successfully
- [ ] Recovery emails sent
- [ ] Recovery links work
- [ ] Discount codes applied
- [ ] Analytics recorded

---

## Production Deployment

1. **Set up external cron:**
   - Call `/api/cron/detect-abandoned` every 10 minutes
   - Call `/api/cron/send-recovery` every 5 minutes

2. **Configure environment:**
   - Ensure `RESEND_API_KEY` is set
   - Ensure `EMAIL_FROM` is set
   - Ensure `NEXTAUTH_URL` is correct

3. **Monitor:**
   - Check recovery analytics dashboard
   - Monitor Resend email delivery
   - Track recovery rate metrics

---

## Summary

**Current State:** Email recovery enabled but not implemented  
**Required Action:** Implement EmailRecoveryService (~2-3 hours)  
**Alternative:** Enable Messenger (requires Facebook setup)  
**Test Data:** Run `setup-test-recovery-data.js` to generate test carts

**Next Steps:**
1. Decide: Email or Messenger?
2. If Email: Follow implementation guide above
3. If Messenger: Enable in config + add PSIDs to carts
4. Test with provided scripts
5. Deploy cron jobs to production
