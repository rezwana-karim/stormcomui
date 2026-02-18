/**
 * SSLCommerz Success Webhook Handler
 * Handles successful payment callbacks from SSLCommerz
 * 
 * Security Features:
 * - Hash signature verification
 * - Amount verification against order
 * - Risk level assessment
 * - Idempotent payment updates
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { SSLCommerzService } from '@/lib/payments/providers/sslcommerz.service';

// Amount tolerance for floating point comparison (0.01 = 1 cent/paisa)
const AMOUNT_TOLERANCE = 0.01;

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get('content-type') || '';
    let data: Record<string, string> = {};
    
    // Handle both form data and JSON
    if (contentType.includes('application/x-www-form-urlencoded') || contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      formData.forEach((value, key) => {
        data[key] = value.toString();
      });
    } else if (contentType.includes('application/json')) {
      data = await req.json();
    } else {
      // Try form data first, then JSON
      try {
        const formData = await req.formData();
        formData.forEach((value, key) => {
          data[key] = value.toString();
        });
      } catch {
        // If formData fails, try to get from URL params (for redirects)
        const url = new URL(req.url);
        url.searchParams.forEach((value, key) => {
          data[key] = value;
        });
      }
    }

    console.log('SSLCommerz Success Callback:', {
      status: data.status,
      tran_id: data.tran_id,
      val_id: data.val_id,
      amount: data.amount,
      currency: data.currency,
      risk_level: data.risk_level,
      contentType,
    });

    // Step 1: Resolve store-specific SSLCommerz credentials from the transaction
    const isSandbox = process.env.SSLCOMMERZ_IS_SANDBOX === 'true';
    let sslService: SSLCommerzService;
    
    try {
      sslService = await SSLCommerzService.createFromTransactionId(data.tran_id);
    } catch {
      console.error('SSLCommerz Success: Could not load store credentials for tran_id:', data.tran_id);
      // Fallback to env vars for backward compatibility
      sslService = new SSLCommerzService();
    }
    
    const isValidHash = sslService.verifyHash(data);
    
    console.log('Hash verification:', { isSandbox, isValidHash, hasVerifySign: !!data.verify_sign });
    
    // In sandbox mode, we're more lenient with hash verification for testing
    if (!isValidHash && !isSandbox) {
      console.error('SSLCommerz Success: Invalid hash signature');
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL}/checkout/failure?reason=invalid_signature`
      );
    }

    // If hash is invalid in sandbox but we have val_id, still try to validate
    if (!isValidHash && isSandbox) {
      console.warn('SSLCommerz Success: Invalid hash signature (sandbox mode - continuing anyway)');
    }

    // Validate payment with SSLCommerz API
    const validation = await sslService.validatePayment(data.val_id);

    if (validation.status === 'VALID' || validation.status === 'VALIDATED') {
      // Extract order details from value_a, value_b, value_c
      const orderId = data.value_a;
      const _organizationId = data.value_b;
      const _storeId = data.value_c;
      
      // Step 2: Fetch order and verify amount matches
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        select: { 
          id: true, 
          totalAmount: true, 
          orderNumber: true,
          paymentStatus: true,
          storeId: true,
        },
      });
      
      if (!order) {
        console.error('SSLCommerz Success: Order not found', orderId);
        return NextResponse.redirect(
          `${process.env.NEXT_PUBLIC_APP_URL}/checkout/failure?reason=order_not_found`
        );
      }
      
      // SECURITY: Verify the payment amount matches the order total
      const paidAmount = parseFloat(data.currency_amount || data.amount);
      if (Math.abs(order.totalAmount - paidAmount) > AMOUNT_TOLERANCE) {
        console.error('SSLCommerz Success: Amount mismatch!', {
          expected: order.totalAmount,
          received: paidAmount,
          orderId,
        });
        return NextResponse.redirect(
          `${process.env.NEXT_PUBLIC_APP_URL}/checkout/failure?reason=amount_mismatch`
        );
      }
      
      // Step 3: Check risk level (0 = Safe, 1 = Risky)
      const riskLevel = parseInt(data.risk_level || '0', 10);
      const riskTitle = data.risk_title || '';
      const isRiskyTransaction = riskLevel > 0;

      // Step 4: Update payment attempt (idempotent check)
      const paymentAttempt = await prisma.paymentAttempt.findFirst({
        where: {
          orderId: orderId,
          sslcommerzTransactionId: data.tran_id,
        },
      });

      if (paymentAttempt) {
        // Idempotency: Don't reprocess already succeeded payments
        if (paymentAttempt.status === 'SUCCEEDED') {
          console.log('SSLCommerz Success: Payment already processed, redirecting');
          // Get store slug for proper redirect
          const store = await prisma.store.findFirst({
            where: { id: order.storeId },
            select: { slug: true },
          });
          const redirectPath = store?.slug 
            ? `/store/${store.slug}/checkout/success?orderId=${orderId}&tranId=${data.tran_id}`
            : `/checkout/success?orderId=${orderId}&tranId=${data.tran_id}`;
          return NextResponse.redirect(`${process.env.NEXT_PUBLIC_APP_URL}${redirectPath}`);
        }
        
        const metadataStr = paymentAttempt.metadata || '{}';
        const existingMetadata = typeof metadataStr === 'string' ? JSON.parse(metadataStr) : {};

        await prisma.paymentAttempt.update({
          where: { id: paymentAttempt.id },
          data: {
            status: 'SUCCEEDED',
            paidAt: new Date(),
            metadata: JSON.stringify({
              ...existingMetadata,
              val_id: data.val_id,
              bank_tran_id: data.bank_tran_id,
              card_type: data.card_type,
              card_no: data.card_no,
              card_issuer: data.card_issuer,
              card_brand: data.card_brand,
              risk_level: riskLevel,
              risk_title: riskTitle,
              store_amount: data.store_amount,
              currency_amount: data.currency_amount,
              validation: validation,
            }),
          },
        });

        // Step 5: Update order status based on risk level
        await prisma.order.update({
          where: { id: orderId },
          data: {
            paymentStatus: 'PAID',
            // Flag risky transactions for manual review
            status: isRiskyTransaction ? 'PENDING' : 'PROCESSING',
            adminNote: isRiskyTransaction 
              ? `⚠️ RISKY TRANSACTION: ${riskTitle}. Please review before fulfillment.`
              : undefined,
          },
        });
        
        if (isRiskyTransaction) {
          console.warn('SSLCommerz Success: Risky transaction detected!', {
            orderId,
            riskLevel,
            riskTitle,
            transactionId: data.tran_id,
          });
        }

        // TODO (Future): Implement platform revenue tracking
        // Platform fee calculation deferred until PlatformRevenue model is added to schema
        // See: Need to add PlatformRevenue model to prisma/schema.prisma
        /*
        // Step 6: Calculate platform fee (using store_amount for actual received amount)
        const storeAmount = parseFloat(data.store_amount) * 100; // Convert to cents (this is after SSLCommerz fee)
        const grossAmount = parseFloat(data.amount) * 100;
        const platformFeePercent = 0.03; // 3%
        const platformFee = Math.round(grossAmount * platformFeePercent);
        const vendorPayout = storeAmount - platformFee;

        // Create platform revenue record
        await prisma.platformRevenue.create({
          data: {
            orderId: orderId,
            organizationId: _organizationId,
            amount: platformFee,
            feeType: 'TRANSACTION',
            currency: data.currency,
            status: 'COLLECTED',
            metadata: JSON.stringify({
              gateway: 'SSLCOMMERZ',
              transactionId: data.tran_id,
            }),
          },
        });
        */

        console.log('Payment processed successfully:', {
          orderId,
          transactionId: data.tran_id,
          amount: data.amount,
          storeAmount: data.store_amount,
          // platformFee and vendorPayout calculation deferred (see TODO above)
          isRisky: isRiskyTransaction,
        });

        // Step 7: Redirect to store-specific success page
        console.log('🔍 [WEBHOOK SUCCESS REDIRECT] Starting redirect process:', {
          orderId,
          'order.storeId': order.storeId,
          'data.value_a': data.value_a,
          'data.value_c': data.value_c,
        });

        let store = null;
        
        // Try to fetch store using order's storeId first
        if (order.storeId) {
          store = await prisma.store.findFirst({
            where: { id: order.storeId },
            select: { slug: true },
          });
          console.log('🔍 [WEBHOOK SUCCESS] Store lookup by order.storeId:', {
            storeId: order.storeId,
            found: !!store,
            slug: store?.slug || 'N/A',
          });
        }
        
        // If not found, try value_c (storeId from payment metadata)
        if (!store && data.value_c) {
          store = await prisma.store.findFirst({
            where: { id: data.value_c },
            select: { slug: true },
          });
          console.log('🔍 [WEBHOOK SUCCESS] Store lookup by value_c:', {
            storeId: data.value_c,
            found: !!store,
            slug: store?.slug || 'N/A',
          });
        }
        
        // MUST have store slug - use a working store if all else fails
        if (!store) {
          console.error('🔴 [WEBHOOK SUCCESS] Store not found - using fallback:', {
            'order.storeId': order.storeId,
            'value_c': data.value_c,
          });
          // Fetch demo-store as fallback (guaranteed to exist)
          store = await prisma.store.findFirst({
            where: { slug: 'demo-store' },
            select: { slug: true },
          });
        }
        
        // Build the redirect path - MUST use store-specific path
        const storeSlug = store?.slug || 'demo-store';
        const redirectPath = `/store/${storeSlug}/checkout/success?orderId=${orderId}&tranId=${data.tran_id}`;
        const redirectUrl = `${process.env.NEXT_PUBLIC_APP_URL}${redirectPath}`;
          
        console.log('✅ [WEBHOOK SUCCESS FINAL REDIRECT]:', {
          redirectPath,
          redirectUrl,
          storeSlug,
          hasValidStore: !!store,
        });
        
        return NextResponse.redirect(redirectUrl);
      }
    }

    // If validation failed, redirect to failure page
    console.error('Payment validation failed:', validation);
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL}/store/demo-store/checkout/failure?reason=validation_failed`
    );

  } catch (error) {
    console.error('SSLCommerz success webhook error:', error);
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL}/store/demo-store/checkout/failure?reason=processing_error`
    );
  }
}

// Handle GET request (redirect from SSLCommerz)
export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const data: Record<string, string> = {};
    
    url.searchParams.forEach((value, key) => {
      data[key] = value;
    });

    console.log('SSLCommerz Success GET Callback:', data);

    // If we have valid data, try to process it
    if (data.val_id) {
      // We have validation data - process it
      const isSandbox = process.env.SSLCOMMERZ_IS_SANDBOX === 'true';
      
      let sslService: SSLCommerzService;
      try {
        sslService = await SSLCommerzService.createFromTransactionId(data.tran_id);
      } catch {
        sslService = new SSLCommerzService();
      }
      
      const isValidHash = sslService.verifyHash(data);
      
      if (!isValidHash && !isSandbox) {
        console.error('SSLCommerz Success GET: Invalid hash signature');
        return NextResponse.redirect(
          `${process.env.NEXT_PUBLIC_APP_URL}/store/demo-store/checkout/failure?reason=invalid_signature`
        );
      }

      // Validate with SSLCommerz
      const validation = await sslService.validatePayment(data.val_id);
      
      if (validation.status === 'VALID' || validation.status === 'VALIDATED') {
        const orderId = data.value_a;
        const storeId = data.value_c;
        
        // Update payment and order
        const paymentAttempt = await prisma.paymentAttempt.findFirst({
          where: {
            orderId: orderId,
            sslcommerzTransactionId: data.tran_id,
          },
        });

        if (paymentAttempt && paymentAttempt.status !== 'SUCCEEDED') {
          await prisma.paymentAttempt.update({
            where: { id: paymentAttempt.id },
            data: {
              status: 'SUCCEEDED',
              paidAt: new Date(),
            },
          });

          await prisma.order.update({
            where: { id: orderId },
            data: {
              paymentStatus: 'PAID',
              status: 'PROCESSING',
            },
          });
        }

        // Redirect to success page
        console.log('🔍 [WEBHOOK SUCCESS GET] Starting redirect process:', {
          orderId,
          storeId,
          'data.value_c': data.value_c,
        });

        let store = null;
        
        // Try to fetch store using storeId from payment metadata
        if (storeId) {
          store = await prisma.store.findFirst({
            where: { id: storeId },
            select: { slug: true },
          });
          console.log('🔍 [WEBHOOK SUCCESS GET] Store lookup by storeId:', {
            storeId,
            found: !!store,
            slug: store?.slug || 'N/A',
          });
        }
        
        // MUST have store slug - use a working store if all else fails
        if (!store) {
          console.error('🔴 [WEBHOOK SUCCESS GET] Store not found - using fallback:', {
            storeId,
          });
          store = await prisma.store.findFirst({
            where: { slug: 'demo-store' },
            select: { slug: true },
          });
        }
        
        // Build the redirect path - MUST use store-specific path
        const storeSlug = store?.slug || 'demo-store';
        const redirectPath = `/store/${storeSlug}/checkout/success?orderId=${orderId}&tranId=${data.tran_id}`;
        const redirectUrl = `${process.env.NEXT_PUBLIC_APP_URL}${redirectPath}`;
        
        console.log('✅ [WEBHOOK SUCCESS GET FINAL REDIRECT]:', {
          redirectPath,
          redirectUrl,
          storeSlug,
          hasValidStore: !!store,
        });
        
        return NextResponse.redirect(redirectUrl);
      }
    }

    // If we don't have proper data or validation fails, redirect to failure
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL}/store/demo-store/checkout/failure?reason=validation_failed`
    );
  } catch (error) {
    console.error('SSLCommerz success webhook GET error:', error);
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL}/store/demo-store/checkout/failure?reason=processing_error`
    );
  }
}
