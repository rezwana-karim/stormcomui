/**
 * SSLCommerz IPN (Instant Payment Notification) Handler
 * Handles server-to-server payment notifications from SSLCommerz
 * 
 * Security Features:
 * - Hash signature verification
 * - Amount verification against order
 * - Risk level assessment
 * - Idempotent payment updates
 * 
 * IPN is more reliable than user redirects as it's server-to-server
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { SSLCommerzService } from '@/lib/payments/providers/sslcommerz.service';

// Amount tolerance for floating point comparison (0.01 = 1 cent/paisa)
const AMOUNT_TOLERANCE = 0.01;

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const data: Record<string, string> = {};
    
    formData.forEach((value, key) => {
      data[key] = value.toString();
    });

    console.log('SSLCommerz IPN Notification:', {
      status: data.status,
      tran_id: data.tran_id,
      val_id: data.val_id,
      amount: data.amount,
      risk_level: data.risk_level,
    });

    // Step 1: Load store-specific SSLCommerz credentials and verify hash
    // CRITICAL: Multi-tenant platform must NEVER use fallback env vars
    let sslService: SSLCommerzService;
    try {
      sslService = await SSLCommerzService.createFromTransactionId(data.tran_id);
    } catch (error) {
      console.error('SSLCommerz IPN: Could not load store credentials for tran_id:', data.tran_id, error);
      console.error('CRITICAL: In multi-tenant SaaS, all payments MUST have store-specific credentials configured in database');
      return NextResponse.json({ 
        error: 'Gateway not configured',
        message: 'Payment gateway not properly configured for this store'
      }, { status: 500 });
    }

    const isValid = sslService.verifyHash(data);
    
    if (!isValid) {
      console.error('SSLCommerz IPN: Invalid hash signature');
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
    }

    // Step 2: Validate with SSLCommerz API
    const validation = await sslService.validatePayment(data.val_id);

    if (validation.status === 'VALID' || validation.status === 'VALIDATED') {
      const orderId = data.value_a;
      const _organizationId = data.value_b;
      const _storeId = data.value_c;
      
      // Step 3: Fetch order and verify amount
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        select: { 
          id: true, 
          totalAmount: true, 
          orderNumber: true,
          paymentStatus: true,
        },
      });
      
      if (!order) {
        console.error('SSLCommerz IPN: Order not found', orderId);
        return NextResponse.json({ error: 'Order not found' }, { status: 404 });
      }
      
      // SECURITY: Verify payment amount matches order total
      const paidAmount = parseFloat(data.currency_amount || data.amount);
      if (Math.abs(order.totalAmount - paidAmount) > AMOUNT_TOLERANCE) {
        console.error('SSLCommerz IPN: Amount mismatch!', {
          expected: order.totalAmount,
          received: paidAmount,
          orderId,
        });
        return NextResponse.json({ error: 'Amount mismatch' }, { status: 400 });
      }
      
      // Step 4: Check risk level
      const riskLevel = parseInt(data.risk_level || '0', 10);
      const riskTitle = data.risk_title || '';
      const isRiskyTransaction = riskLevel > 0;

      // Step 5: Update payment attempt (idempotent)
      const paymentAttempt = await prisma.paymentAttempt.findFirst({
        where: {
          orderId: orderId,
          sslcommerzTransactionId: data.tran_id,
        },
      });

      if (paymentAttempt && paymentAttempt.status !== 'SUCCEEDED') {
        const metadataStr = paymentAttempt.metadata || '{}';
        const existingMetadata = typeof metadataStr === 'string' ? JSON.parse(metadataStr) : {};

        await prisma.paymentAttempt.update({
          where: { id: paymentAttempt.id },
          data: {
            status: 'SUCCEEDED',
            paidAt: new Date(),
            metadata: JSON.stringify({
              ...existingMetadata,
              ipn_received: true,
              ipn_timestamp: new Date().toISOString(),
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

        // Step 6: Update order status (only if not already paid)
        if (order.paymentStatus !== 'PAID') {
          await prisma.order.update({
            where: { id: orderId },
            data: {
              paymentStatus: 'PAID',
              status: isRiskyTransaction ? 'PENDING' : 'PROCESSING',
              adminNote: isRiskyTransaction 
                ? `⚠️ RISKY TRANSACTION (IPN): ${riskTitle}. Please review before fulfillment.`
                : undefined,
            },
          });
        }
        
        // TODO (Future): Implement platform revenue tracking
        // Platform fee calculation deferred until PlatformRevenue model is added to schema
        // See: Need to add PlatformRevenue model to prisma/schema.prisma
        /*
        // Step 7: Create platform revenue record if not exists
        const existingRevenue = await prisma.platformRevenue.findFirst({
          where: { orderId: orderId },
        });
        
        if (!existingRevenue) {
          const grossAmount = parseFloat(data.amount) * 100;
          const platformFeePercent = 0.03;
          const platformFee = Math.round(grossAmount * platformFeePercent);
          
          await prisma.platformRevenue.create({
            data: {
              orderId: orderId,
              organizationId: organizationId,
              amount: platformFee,
              feeType: 'TRANSACTION',
              currency: data.currency || 'BDT',
              status: 'COLLECTED',
              metadata: JSON.stringify({
                gateway: 'SSLCOMMERZ',
                transactionId: data.tran_id,
                source: 'IPN',
              }),
            },
          });
        }
        */

        console.log('IPN: Payment confirmed', {
          orderId,
          transactionId: data.tran_id,
          amount: data.amount,
          storeAmount: data.store_amount,
          isRisky: isRiskyTransaction,
        });
      } else if (paymentAttempt?.status === 'SUCCEEDED') {
        console.log('IPN: Payment already processed (idempotent)', {
          orderId,
          transactionId: data.tran_id,
        });
      }

      return NextResponse.json({ status: 'success' });
    } else {
      console.error('IPN: Validation failed', validation);
      return NextResponse.json({ error: 'Validation failed' }, { status: 400 });
    }

  } catch (error) {
    console.error('SSLCommerz IPN error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
