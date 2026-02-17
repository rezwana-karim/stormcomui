/**
 * Email Recovery Service
 * 
 * Sends abandoned cart recovery emails via Resend.
 * Generates recovery tokens with unique links for cart restoration.
 * 
 * @module lib/services/cart/email-recovery.service
 */

import { prisma } from '@/lib/prisma';
import { RecoveryChannel, RecoveryMessageStatus } from '@prisma/client';
import { logger } from '@/lib/logger';
import { recoveryTokenService } from './token.service';
import { cartService } from './cart.service';
import type { CartWithItems, VendorRecoverySettings } from './types';

// ============================================================================
// Constants
// ============================================================================

const APP_URL = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
const FROM_EMAIL = process.env.EMAIL_FROM || 'StormCom <noreply@stormcom.app>';

// ============================================================================
// Email Recovery Service
// ============================================================================

export class EmailRecoveryService {
  /**
   * Send a recovery email for an abandoned cart
   */
  async sendRecoveryEmail(
    cart: CartWithItems,
    sequenceNumber: number = 1
  ): Promise<{
    success: boolean;
    messagesSent: number;
    errors: string[];
  }> {
    const errors: string[] = [];

    if (!cart.email) {
      return {
        success: false,
        messagesSent: 0,
        errors: ['Cart has no email address'],
      };
    }

    // Get the store for this cart
    const store = cart.storeId
      ? await prisma.store.findUnique({
          where: { id: cart.storeId },
          select: { id: true, name: true, slug: true },
        })
      : null;

    if (!store) {
      return {
        success: false,
        messagesSent: 0,
        errors: ['Store not found for cart'],
      };
    }

    // Get vendor recovery config
    const recoveryConfig = await prisma.vendorRecoveryConfig.findUnique({
      where: { storeId: store.id },
    });

    if (!recoveryConfig || !recoveryConfig.isEnabled) {
      return {
        success: false,
        messagesSent: 0,
        errors: ['Recovery not enabled for store'],
      };
    }

    // Generate recovery token
    let tokenResult: { token: string; tokenId: string; expiresAt: Date };
    try {
      tokenResult = await recoveryTokenService.generateToken({
        cartId: cart.id,
        storeId: store.id,
        expiresInHours: recoveryConfig.tokenExpiryHours,
      });
    } catch (tokenError) {
      return {
        success: false,
        messagesSent: 0,
        errors: [`Failed to generate recovery token: ${tokenError instanceof Error ? tokenError.message : 'Unknown error'}`],
      };
    }

    // Build recovery URL
    const recoveryUrl = `${APP_URL}/store/${store.slug}/recover?token=${tokenResult.token}`;

    // Determine discount for second+ messages
    let discountCode: string | null = null;
    let discountValue: number | null = null;
    let discountType: 'PERCENTAGE' | 'FIXED' | null = null;

    if (sequenceNumber > 1 && recoveryConfig.enableDiscount) {
      discountCode = `RECOVER-${cart.id.substring(0, 8).toUpperCase()}`;
      discountValue = recoveryConfig.discountValue;
      discountType = recoveryConfig.discountType as 'PERCENTAGE' | 'FIXED' | null;
    }

    // Build email HTML
    const emailHtml = this.buildRecoveryEmailHtml(
      cart,
      store.name,
      recoveryUrl,
      sequenceNumber,
      discountCode,
      discountType as 'PERCENTAGE' | 'FIXED' | null,
      discountValue
    );

    const subject = sequenceNumber === 1
      ? `You left items in your cart at ${store.name}`
      : `Complete your purchase at ${store.name} – Special offer inside!`;

    // Create recovery message record
    const recoveryMessage = await prisma.recoveryMessage.create({
      data: {
        cartId: cart.id,
        storeId: store.id,
        channel: 'EMAIL' as RecoveryChannel,
        sequenceNumber,
        status: 'SENDING' as RecoveryMessageStatus,
        tokenId: tokenResult.tokenId,
        discountCode,
        discountType: discountType as import('@prisma/client').DiscountType | null,
        discountValue,
        subject,
        body: emailHtml,
      },
    });

    try {
      // Send via Resend
      const { Resend } = await import('resend');
      const resendApiKey = process.env.RESEND_API_KEY;

      if (!resendApiKey || resendApiKey === 're_dummy_key_for_build') {
        // Dev mode - log the recovery email instead of sending
        logger.info('[DEV MODE] Recovery email would be sent', {
          to: cart.email,
          subject,
          recoveryUrl,
          cartId: cart.id,
          sequenceNumber,
          discountCode,
        });

        // Mark as sent (simulated in dev)
        await prisma.recoveryMessage.update({
          where: { id: recoveryMessage.id },
          data: {
            status: 'SENT' as RecoveryMessageStatus,
            sentAt: new Date(),
            externalMessageId: `dev-${Date.now()}`,
          },
        });

        // Update cart status
        await prisma.cart.update({
          where: { id: cart.id },
          data: { status: 'RECOVERY_SENT' },
        });

        return {
          success: true,
          messagesSent: 1,
          errors: [],
        };
      }

      const resend = new Resend(resendApiKey);
      const { data, error } = await resend.emails.send({
        from: FROM_EMAIL,
        to: cart.email,
        subject,
        html: emailHtml,
      });

      if (error) {
        throw new Error(error.message);
      }

      // Update message record with success
      await prisma.recoveryMessage.update({
        where: { id: recoveryMessage.id },
        data: {
          status: 'SENT' as RecoveryMessageStatus,
          sentAt: new Date(),
          externalMessageId: data?.id || null,
        },
      });

      // Update cart status
      await prisma.cart.update({
        where: { id: cart.id },
        data: { status: 'RECOVERY_SENT' },
      });

      logger.info('Recovery email sent', {
        messageId: recoveryMessage.id,
        cartId: cart.id,
        to: cart.email,
        sequenceNumber,
        storeId: store.id,
      });

      return {
        success: true,
        messagesSent: 1,
        errors: [],
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      // Update message record with failure
      await prisma.recoveryMessage.update({
        where: { id: recoveryMessage.id },
        data: {
          status: 'FAILED' as RecoveryMessageStatus,
          error: errorMessage,
        },
      });

      logger.error('Failed to send recovery email', {
        messageId: recoveryMessage.id,
        cartId: cart.id,
        error: errorMessage,
        errorStack: error instanceof Error ? error.stack : undefined,
      });

      return {
        success: false,
        messagesSent: 0,
        errors: [errorMessage],
      };
    }
  }

  /**
   * Build recovery email HTML
   */
  private buildRecoveryEmailHtml(
    cart: CartWithItems,
    storeName: string,
    recoveryUrl: string,
    sequenceNumber: number,
    discountCode: string | null,
    discountType: 'PERCENTAGE' | 'FIXED' | null,
    discountValue: number | null
  ): string {
    const itemsHtml = cart.items
      .map(
        (item) => `
        <tr>
          <td style="padding: 12px; border-bottom: 1px solid #eee;">
            ${item.image ? `<img src="${item.image}" alt="${item.productName}" style="width: 60px; height: 60px; object-fit: cover; border-radius: 4px;" />` : ''}
          </td>
          <td style="padding: 12px; border-bottom: 1px solid #eee;">
            <strong>${item.productName}</strong>
            ${item.variantName ? `<br/><span style="color: #666; font-size: 13px;">${item.variantName}</span>` : ''}
          </td>
          <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: center;">
            ${item.quantity}
          </td>
          <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: right;">
            $${item.subtotal.toFixed(2)}
          </td>
        </tr>`
      )
      .join('');

    const discountHtml = discountCode && discountType && discountValue
      ? `
        <div style="background: #f0fdf4; border: 1px solid #86efac; border-radius: 8px; padding: 16px; margin: 20px 0; text-align: center;">
          <p style="margin: 0 0 8px; font-size: 16px; font-weight: bold; color: #15803d;">
            Special Offer Just For You!
          </p>
          <p style="margin: 0 0 8px; font-size: 14px; color: #166534;">
            Use code <strong style="font-size: 18px; letter-spacing: 1px;">${discountCode}</strong> for 
            ${discountType === 'PERCENTAGE' ? `${discountValue}% off` : `$${discountValue} off`} your order
          </p>
        </div>`
      : '';

    const headline = sequenceNumber === 1
      ? 'You left something behind!'
      : 'Still thinking about it?';

    const subheadline = sequenceNumber === 1
      ? 'Your cart is waiting for you. Complete your purchase before these items sell out.'
      : `Don't miss out! Your items are still available${discountCode ? ' — plus we have a special offer for you.' : '.'}`;

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; padding: 20px 0; border-bottom: 2px solid #f0f0f0;">
          <h1 style="margin: 0; font-size: 24px; color: #111;">${storeName}</h1>
        </div>
        
        <div style="padding: 30px 0;">
          <h2 style="text-align: center; font-size: 22px; color: #111; margin: 0 0 10px;">
            ${headline}
          </h2>
          <p style="text-align: center; color: #666; font-size: 15px; margin: 0 0 30px;">
            ${subheadline}
          </p>
          
          ${discountHtml}

          <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
            <thead>
              <tr style="background: #f8f9fa;">
                <th style="padding: 10px; text-align: left; width: 70px;"></th>
                <th style="padding: 10px; text-align: left;">Product</th>
                <th style="padding: 10px; text-align: center;">Qty</th>
                <th style="padding: 10px; text-align: right;">Price</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="3" style="padding: 12px; text-align: right; font-weight: bold;">Total:</td>
                <td style="padding: 12px; text-align: right; font-weight: bold; font-size: 18px;">
                  $${cart.totalValue.toFixed(2)}
                </td>
              </tr>
            </tfoot>
          </table>

          <div style="text-align: center; margin: 30px 0;">
            <a href="${recoveryUrl}" style="display: inline-block; background: #111; color: #fff; padding: 14px 40px; text-decoration: none; border-radius: 6px; font-size: 16px; font-weight: 600;">
              Complete My Purchase
            </a>
          </div>

          <p style="text-align: center; color: #999; font-size: 13px;">
            This link will expire in 72 hours.
          </p>
        </div>
        
        <div style="border-top: 1px solid #eee; padding: 20px 0; text-align: center; color: #999; font-size: 12px;">
          <p>You received this email because you started a checkout at ${storeName}.</p>
          <p>If you no longer wish to receive these emails, you can ignore this message.</p>
        </div>
      </body>
      </html>
    `;
  }
}

// Singleton instance
export const emailRecoveryService = new EmailRecoveryService();
