/**
 * Recovery Token Service
 * 
 * Generates and validates secure, expiring tokens for cart restoration.
 * Uses HMAC-SHA256 for token signing with vendor isolation.
 * 
 * @module lib/services/cart/token.service
 */

import { prisma } from '@/lib/prisma';
import { createHmac, randomBytes, timingSafeEqual } from 'crypto';
import { logger } from '@/lib/logger';
import {
  GenerateRecoveryTokenInput,
  ValidatedRecoveryToken,
} from './types';

// ============================================================================
// Constants
// ============================================================================

/** Default token expiry in hours */
const DEFAULT_TOKEN_EXPIRY_HOURS = 72;

/** Token secret from environment (MUST be set in production) */
const TOKEN_SECRET = process.env.RECOVERY_TOKEN_SECRET || 'development-secret-change-in-production';

/** Token prefix for identification */
const TOKEN_PREFIX = 'rcv_';

// ============================================================================
// Recovery Token Service
// ============================================================================

export class RecoveryTokenService {
  /**
   * Generate a secure recovery token
   */
  async generateToken(input: GenerateRecoveryTokenInput): Promise<{
    token: string;
    tokenId: string;
    expiresAt: Date;
  }> {
    const { cartId, storeId, expiresInHours, maxUses } = input;

    // Validate cart exists and is recoverable
    const cart = await prisma.cart.findUnique({
      where: { id: cartId },
      select: { id: true, status: true },
    });

    if (!cart) {
      throw new Error('Cart not found');
    }

    const recoverableStatuses = ['ABANDONED', 'RECOVERY_SENT', 'CHECKOUT_INITIATED'];
    if (!recoverableStatuses.includes(cart.status)) {
      throw new Error('Cart is not in a recoverable state');
    }

    // Generate random token bytes
    const randomPart = randomBytes(24).toString('base64url');

    // Create payload for HMAC
    const payload = {
      cartId,
      storeId,
      random: randomPart,
      timestamp: Date.now(),
    };

    // Generate HMAC signature
    const signature = this.generateSignature(JSON.stringify(payload));

    // Combine into final token
    const tokenValue = `${TOKEN_PREFIX}${randomPart}.${signature.substring(0, 16)}`;

    // Calculate expiry
    const expiresAt = new Date();
    expiresAt.setHours(
      expiresAt.getHours() + (expiresInHours || DEFAULT_TOKEN_EXPIRY_HOURS)
    );

    // Store token in database
    const tokenRecord = await prisma.recoveryToken.create({
      data: {
        token: tokenValue,
        cartId,
        storeId,
        expiresAt,
        maxUses: maxUses || 1,
      },
    });

    logger.info('Recovery token generated', {
      tokenId: tokenRecord.id,
      cartId,
      storeId,
      expiresAt,
    });

    return {
      token: tokenValue,
      tokenId: tokenRecord.id,
      expiresAt,
    };
  }

  /**
   * Validate a recovery token
   */
  async validateToken(
    token: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<ValidatedRecoveryToken> {
    // Basic format validation
    if (!token || !token.startsWith(TOKEN_PREFIX)) {
      return {
        isValid: false,
        error: 'Invalid token format',
      };
    }

    // Find token in database
    const tokenRecord = await prisma.recoveryToken.findUnique({
      where: { token },
      include: {
        cart: {
          select: {
            id: true,
            status: true,
          },
        },
      },
    });

    if (!tokenRecord) {
      logger.warn('Recovery token not found', { token: token.substring(0, 20) });
      return {
        isValid: false,
        error: 'Token not found',
      };
    }

    // Check expiration
    if (tokenRecord.expiresAt < new Date()) {
      logger.info('Recovery token expired', { tokenId: tokenRecord.id });
      return {
        isValid: false,
        error: 'Token has expired',
        isExpired: true,
        cartId: tokenRecord.cartId,
        storeId: tokenRecord.storeId,
        tokenId: tokenRecord.id,
      };
    }

    // Check usage limit
    if (tokenRecord.useCount >= tokenRecord.maxUses) {
      logger.info('Recovery token already used', { tokenId: tokenRecord.id });
      return {
        isValid: false,
        error: 'Token has already been used',
        isUsed: true,
        cartId: tokenRecord.cartId,
        storeId: tokenRecord.storeId,
        tokenId: tokenRecord.id,
      };
    }

    // Check cart status (can't recover already converted carts)
    if (tokenRecord.cart?.status === 'CONVERTED') {
      return {
        isValid: false,
        error: 'Cart has already been converted to an order',
        cartId: tokenRecord.cartId,
        storeId: tokenRecord.storeId,
        tokenId: tokenRecord.id,
      };
    }

    // Token is valid - increment use count
    await prisma.recoveryToken.update({
      where: { id: tokenRecord.id },
      data: {
        useCount: { increment: 1 },
        usedAt: new Date(),
        usedIpAddress: ipAddress,
        usedUserAgent: userAgent,
      },
    });

    logger.info('Recovery token validated', {
      tokenId: tokenRecord.id,
      cartId: tokenRecord.cartId,
      storeId: tokenRecord.storeId,
    });

    return {
      isValid: true,
      cartId: tokenRecord.cartId,
      storeId: tokenRecord.storeId,
      tokenId: tokenRecord.id,
    };
  }

  /**
   * Invalidate a token (mark as fully used)
   */
  async invalidateToken(tokenId: string): Promise<void> {
    await prisma.recoveryToken.update({
      where: { id: tokenId },
      data: {
        useCount: { increment: 100 }, // Effectively invalidate
        usedAt: new Date(),
      },
    });

    logger.info('Recovery token invalidated', { tokenId });
  }

  /**
   * Generate recovery URL with token
   */
  generateRecoveryUrl(
    token: string,
    storeSlug: string,
    baseUrl: string
  ): string {
    // The recovery link should hit the restore API, which will set cookies and
    // redirect the user to the correct store checkout.
    const url = new URL('/api/recovery/restore', baseUrl);
    url.searchParams.set('token', token);
    // Carry storeSlug for better error redirects even if token validation fails
    // due to transient DB/network issues.
    url.searchParams.set('storeSlug', storeSlug);
    return url.toString();
  }

  /**
   * Generate short URL for Messenger (optional URL shortening)
   */
  async generateShortUrl(
    longUrl: string,
    _storeId: string
  ): Promise<string> {
    // For production, integrate with a URL shortener service
    // like Bitly, Rebrandly, or your own shortener
    
    // For now, return the long URL
    // TODO: Implement URL shortening service integration
    return longUrl;
  }

  /**
   * Clean up expired tokens
   */
  async cleanupExpiredTokens(): Promise<number> {
    const result = await prisma.recoveryToken.deleteMany({
      where: {
        expiresAt: { lt: new Date() },
      },
    });

    logger.info(`Cleaned up ${result.count} expired recovery tokens`);
    return result.count;
  }

  /**
   * Get token statistics for a store
   */
  async getTokenStats(
    storeId: string,
    startDate: Date,
    endDate: Date
  ): Promise<{
    generated: number;
    used: number;
    expired: number;
    conversionRate: number;
  }> {
    const [generated, used, expired] = await Promise.all([
      prisma.recoveryToken.count({
        where: {
          storeId,
          createdAt: { gte: startDate, lte: endDate },
        },
      }),
      prisma.recoveryToken.count({
        where: {
          storeId,
          createdAt: { gte: startDate, lte: endDate },
          usedAt: { not: null },
        },
      }),
      prisma.recoveryToken.count({
        where: {
          storeId,
          createdAt: { gte: startDate, lte: endDate },
          expiresAt: { lt: new Date() },
          usedAt: null,
        },
      }),
    ]);

    return {
      generated,
      used,
      expired,
      conversionRate: generated > 0 ? (used / generated) * 100 : 0,
    };
  }

  /**
   * Generate HMAC signature for token
   */
  private generateSignature(data: string): string {
    return createHmac('sha256', TOKEN_SECRET)
      .update(data)
      .digest('base64url');
  }

  /**
   * Verify HMAC signature (constant-time comparison)
   */
  private verifySignature(data: string, signature: string): boolean {
    const expected = this.generateSignature(data);
    const signatureBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expected);

    if (signatureBuffer.length !== expectedBuffer.length) {
      return false;
    }

    return timingSafeEqual(signatureBuffer, expectedBuffer);
  }
}

// Export singleton instance
export const recoveryTokenService = new RecoveryTokenService();
