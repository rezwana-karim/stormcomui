// src/lib/services/bkash.service.ts
// bKash Payment Gateway Service - Complete API wrapper for bKash Checkout (URL-based)
// Based on official bKash API documentation: https://developer.bka.sh/docs
// Supports both platform-level and store-specific credentials
// Includes MOCK MODE for development testing when sandbox credentials are unavailable

import { prisma } from '@/lib/prisma';
import { PaymentGateway, PaymentAttemptStatus } from '@prisma/client';
import { decrypt } from '@/lib/encryption';

// ============================================================================
// MOCK MODE CONFIGURATION
// ============================================================================

/**
 * Enable mock mode for development testing when bKash sandbox credentials are unavailable
 * Set BKASH_MOCK_MODE=true in .env.local to enable
 * 
 * Mock mode simulates the complete payment flow:
 * - Grant Token: Returns mock token
 * - Create Payment: Returns mock paymentID and redirect URL
 * - Execute Payment: Returns mock transaction ID
 * - Query Payment: Returns mock payment status
 * - Refund: Returns mock refund transaction
 * 
 * Test wallet for mock mode:
 * - Number: 01770618575
 * - OTP: 123456
 * - PIN: 12121
 */
const BKASH_MOCK_MODE = process.env.BKASH_MOCK_MODE === 'true' || process.env.NODE_ENV === 'development';

/**
 * Generate mock bKash responses for development testing
 */
function generateMockPaymentId(): string {
  return `MOCK${Date.now()}${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
}

function generateMockTrxId(): string {
  return `${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
}

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

/**
 * bKash API Configuration
 */
export interface BkashConfig {
  appKey: string;
  appSecret: string;
  username: string;
  password: string;
  baseUrl: string;
  callbackUrl: string;
}

/**
 * Token response from Grant Token API
 */
export interface BkashTokenResponse {
  statusCode: string;
  statusMessage: string;
  id_token: string;
  token_type: string;
  expires_in: number;
  refresh_token: string;
}

/**
 * Create Payment Request
 */
export interface CreatePaymentRequest {
  orderId: string;
  amount: string;
  merchantInvoiceNumber: string;
  payerReference?: string;
  merchantAssociationInfo?: string;
}

/**
 * Create Payment Response
 */
export interface CreatePaymentResponse {
  statusCode: string;
  statusMessage: string;
  paymentID: string;
  bkashURL: string;
  callbackURL: string;
  successCallbackURL: string;
  failureCallbackURL: string;
  cancelledCallbackURL: string;
  amount: string;
  intent: string;
  currency: string;
  paymentCreateTime: string;
  transactionStatus: string;
  merchantInvoiceNumber: string;
}

/**
 * Execute Payment Response
 */
export interface ExecutePaymentResponse {
  statusCode: string;
  statusMessage: string;
  paymentID: string;
  payerReference: string;
  customerMsisdn: string;
  trxID: string;
  amount: string;
  transactionStatus: string;
  paymentExecuteTime: string;
  currency: string;
  intent: string;
  merchantInvoiceNumber: string;
}

/**
 * Query Payment Response
 */
export interface QueryPaymentResponse {
  statusCode: string;
  statusMessage: string;
  paymentID: string;
  mode: string;
  payerReference: string;
  paymentCreateTime: string;
  paymentExecuteTime?: string;
  trxID?: string;
  transactionStatus: string;
  amount: string;
  currency: string;
  intent: string;
  merchantInvoice: string;
  userVerificationStatus: string;
}

/**
 * Refund Request
 */
export interface RefundRequest {
  paymentId: string;
  trxId: string;
  refundAmount: string;
  sku?: string;
  reason: string;
}

/**
 * Refund Response
 */
export interface RefundResponse {
  originalTrxId: string;
  refundTrxId: string;
  refundTransactionStatus: string;
  originalTrxAmount: string;
  refundAmount: string;
  currency: string;
  completedTime: string;
  sku?: string;
  reason: string;
}

/**
 * bKash Error Response
 */
export interface BkashErrorResponse {
  statusCode?: string;
  statusMessage?: string;
  errorCode?: string;
  errorMessage?: string;
  internalCode?: string;
  externalCode?: string;
  errorMessageEn?: string;
  errorMessageBn?: string;
}

/**
 * Callback Query Parameters from bKash
 */
export interface BkashCallbackParams {
  paymentID: string;
  status: 'success' | 'failure' | 'cancel';
  signature?: string;
}

// ============================================================================
// TOKEN CACHE (In-memory with expiry tracking)
// ============================================================================

interface CachedToken {
  idToken: string;
  refreshToken: string;
  expiresAt: Date;
  refreshExpiresAt: Date; // Refresh token valid for 28 days
}

// Store-specific token cache (keyed by storeId)
const tokenCacheMap = new Map<string, CachedToken>();
// Platform-level token cache (fallback)
let platformTokenCache: CachedToken | null = null;

// ============================================================================
// STORE CREDENTIALS HELPER
// ============================================================================

/**
 * Get bKash credentials for a specific store
 * Falls back to platform credentials if store has none configured
 */
async function getStoreCredentials(storeId?: string): Promise<BkashConfig | null> {
  // If storeId provided, try to get store-specific credentials
  if (storeId) {
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: {
        bkashEnabled: true,
        bkashAppKey: true,
        bkashAppSecret: true,
        bkashUsername: true,
        bkashPassword: true,
        bkashSandboxMode: true,
      },
    });

    if (store?.bkashEnabled && store.bkashAppKey && store.bkashAppSecret && store.bkashUsername && store.bkashPassword) {
      const baseUrl = store.bkashSandboxMode 
        ? 'https://tokenized.sandbox.bka.sh/v1.2.0-beta'
        : 'https://tokenized.pay.bka.sh/v1.2.0-beta';
      
      return {
        appKey: decrypt(store.bkashAppKey),
        appSecret: decrypt(store.bkashAppSecret),
        username: decrypt(store.bkashUsername),
        password: decrypt(store.bkashPassword),
        baseUrl,
        callbackUrl: process.env.BKASH_CALLBACK_URL || 'http://localhost:3000/api/bkash/callback',
      };
    }
  }

  // Fall back to platform-level credentials
  const appKey = process.env.BKASH_APP_KEY;
  const appSecret = process.env.BKASH_APP_SECRET;
  const username = process.env.BKASH_USERNAME;
  const password = process.env.BKASH_PASSWORD;

  if (appKey && appSecret && username && password) {
    return {
      appKey,
      appSecret,
      username,
      password,
      baseUrl: process.env.BKASH_BASE_URL || 'https://tokenized.sandbox.bka.sh/v1.2.0-beta',
      callbackUrl: process.env.BKASH_CALLBACK_URL || 'http://localhost:3000/api/bkash/callback',
    };
  }

  return null;
}

// ============================================================================
// SERVICE CLASS
// ============================================================================

export class BkashService {
  private static instance: BkashService;
  private config: BkashConfig;

  private constructor() {
    this.config = {
      appKey: process.env.BKASH_APP_KEY || '',
      appSecret: process.env.BKASH_APP_SECRET || '',
      username: process.env.BKASH_USERNAME || '',
      password: process.env.BKASH_PASSWORD || '',
      baseUrl: process.env.BKASH_BASE_URL || 'https://tokenized.sandbox.bka.sh/v1.2.0-beta',
      callbackUrl: process.env.BKASH_CALLBACK_URL || 'http://localhost:3000/api/bkash/callback',
    };
  }

  public static getInstance(): BkashService {
    if (!BkashService.instance) {
      BkashService.instance = new BkashService();
    }
    return BkashService.instance;
  }

  /**
   * Get config for a specific store (or platform default)
   */
  async getConfigForStore(storeId?: string): Promise<BkashConfig | null> {
    return getStoreCredentials(storeId);
  }

  /**
   * Check if bKash is configured for a store
   * In MOCK MODE: Always returns true (allows testing without real credentials)
   */
  async isConfiguredForStore(storeId?: string): Promise<boolean> {
    // In mock mode, always consider bKash as configured
    if (BKASH_MOCK_MODE) {
      return true;
    }
    const config = await getStoreCredentials(storeId);
    return config !== null;
  }

  /**
   * Check if mock mode is enabled
   */
  isMockMode(): boolean {
    return BKASH_MOCK_MODE;
  }

  /**
   * Check if bKash is properly configured (platform-level)
   */
  isConfigured(): boolean {
    // In mock mode, consider as configured
    if (BKASH_MOCK_MODE) {
      return true;
    }
    return !!(
      this.config.appKey &&
      this.config.appSecret &&
      this.config.username &&
      this.config.password
    );
  }

  /**
   * Get configuration status for debugging
   */
  getConfigStatus(): { configured: boolean; missing: string[] } {
    const missing: string[] = [];
    if (!this.config.appKey) missing.push('BKASH_APP_KEY');
    if (!this.config.appSecret) missing.push('BKASH_APP_SECRET');
    if (!this.config.username) missing.push('BKASH_USERNAME');
    if (!this.config.password) missing.push('BKASH_PASSWORD');
    return { configured: missing.length === 0, missing };
  }

  // ============================================================================
  // TOKEN MANAGEMENT (Store-aware)
  // ============================================================================

  /**
   * Get valid authentication token for a specific store or platform
   * Uses store-specific cache when storeId is provided
   */
  async getAuthToken(storeId?: string): Promise<string> {
    const config = await getStoreCredentials(storeId);
    if (!config) {
      throw new BkashApiError('bKash not configured', { statusCode: 'CONFIG_ERROR', statusMessage: `bKash not configured for store: ${storeId || 'platform'}` });
    }

    const cacheKey = storeId || 'platform';
    const now = new Date();
    const tokenCache = storeId ? tokenCacheMap.get(cacheKey) : platformTokenCache;

    // Check if we have a valid cached token
    if (tokenCache) {
      // Token still valid (with 5 minute buffer)
      const bufferTime = 5 * 60 * 1000; // 5 minutes
      if (tokenCache.expiresAt.getTime() - bufferTime > now.getTime()) {
        return tokenCache.idToken;
      }

      // Token expired but refresh token still valid - try refresh
      if (tokenCache.refreshExpiresAt.getTime() > now.getTime()) {
        try {
          return await this.refreshTokenWithConfig(tokenCache.refreshToken, config, storeId);
        } catch (error) {
          console.warn('[bKash] Refresh token failed, getting new grant token:', error);
        }
      }
    }

    // Get new grant token
    return await this.grantTokenWithConfig(config, storeId);
  }

  /**
   * Grant Token API with specific config
   */
  async grantTokenWithConfig(config: BkashConfig, storeId?: string): Promise<string> {
    const url = `${config.baseUrl}/tokenized/checkout/token/grant`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'username': config.username,
        'password': config.password,
      },
      body: JSON.stringify({
        app_key: config.appKey,
        app_secret: config.appSecret,
      }),
    });

    const data = await response.json();

    if (data.statusCode !== '0000' || !data.id_token) {
      throw new BkashApiError('Grant token failed', data);
    }

    // Cache the token
    const now = new Date();
    const newCache: CachedToken = {
      idToken: data.id_token,
      refreshToken: data.refresh_token,
      expiresAt: new Date(now.getTime() + (data.expires_in || 3600) * 1000),
      refreshExpiresAt: new Date(now.getTime() + 28 * 24 * 60 * 60 * 1000),
    };

    if (storeId) {
      tokenCacheMap.set(storeId, newCache);
    } else {
      platformTokenCache = newCache;
    }

    console.log('[bKash] Grant token successful for', storeId || 'platform');
    return data.id_token;
  }

  /**
   * Refresh Token API with specific config
   */
  async refreshTokenWithConfig(refreshToken: string, config: BkashConfig, storeId?: string): Promise<string> {
    const url = `${config.baseUrl}/tokenized/checkout/token/refresh`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'username': config.username,
        'password': config.password,
      },
      body: JSON.stringify({
        app_key: config.appKey,
        app_secret: config.appSecret,
        refresh_token: refreshToken,
      }),
    });

    const data = await response.json();

    if (data.statusCode !== '0000' || !data.id_token) {
      throw new BkashApiError('Refresh token failed', data);
    }

    // Update cache
    const now = new Date();
    const existingCache = storeId ? tokenCacheMap.get(storeId) : platformTokenCache;
    const newCache: CachedToken = {
      idToken: data.id_token,
      refreshToken: data.refresh_token,
      expiresAt: new Date(now.getTime() + (data.expires_in || 3600) * 1000),
      refreshExpiresAt: existingCache?.refreshExpiresAt || new Date(now.getTime() + 28 * 24 * 60 * 60 * 1000),
    };

    if (storeId) {
      tokenCacheMap.set(storeId, newCache);
    } else {
      platformTokenCache = newCache;
    }

    console.log('[bKash] Token refreshed for', storeId || 'platform');
    return data.id_token;
  }

  // Legacy methods for backward compatibility
  async grantToken(): Promise<string> {
    return this.grantTokenWithConfig(this.config);
  }

  async refreshToken(refreshToken: string): Promise<string> {
    return this.refreshTokenWithConfig(refreshToken, this.config);
  }

  // ============================================================================
  // PAYMENT OPERATIONS
  // ============================================================================

  /**
   * Create Payment API - Initiate a payment request (Platform-level)
   * POST /tokenized/checkout/create
   * 
   * Returns bkashURL where customer should be redirected
   */
  async createPayment(request: CreatePaymentRequest): Promise<CreatePaymentResponse> {
    const idToken = await this.getAuthToken();
    const url = `${this.config.baseUrl}/tokenized/checkout/create`;

    const requestBody = {
      mode: '0011', // Checkout URL-based mode
      payerReference: request.payerReference || request.orderId,
      callbackURL: this.config.callbackUrl,
      amount: request.amount,
      currency: 'BDT',
      intent: 'sale',
      merchantInvoiceNumber: request.merchantInvoiceNumber,
      merchantAssociationInfo: request.merchantAssociationInfo,
    };

    console.log('[bKash] Creating payment:', { ...requestBody, callbackURL: '***' });

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': idToken,
        'X-App-Key': this.config.appKey,
      },
      body: JSON.stringify(requestBody),
    });

    const data = await response.json();

    if (data.statusCode !== '0000') {
      throw new BkashApiError('Create payment failed', data);
    }

    // Save payment record to database
    await this.savePaymentRecord({
      orderId: request.orderId,
      paymentId: data.paymentID,
      amount: parseFloat(request.amount),
      merchantInvoiceNumber: request.merchantInvoiceNumber,
      status: 'INITIATED',
      bkashUrl: data.bkashURL,
      rawResponse: JSON.stringify(data),
    });

    console.log('[bKash] Payment created:', data.paymentID);
    return data;
  }

  /**
   * Create Payment API for a specific store
   * Uses store-specific bKash credentials
   * POST /tokenized/checkout/create
   * 
   * Returns bkashURL where customer should be redirected
   * 
   * In MOCK MODE: Returns simulated payment response for development testing
   */
  async createPaymentForStore(request: CreatePaymentRequest, storeId: string): Promise<CreatePaymentResponse> {
    // MOCK MODE: Simulate bKash payment creation for development
    if (BKASH_MOCK_MODE) {
      console.log('[bKash MOCK] Creating mock payment for store:', storeId);
      
      const mockPaymentId = generateMockPaymentId();
      const now = new Date().toISOString();
      const callbackUrl = process.env.BKASH_CALLBACK_URL || 'http://localhost:3000/api/bkash/callback';
      
      // Create mock bKash URL that redirects to our mock payment page
      const mockBkashUrl = `/api/bkash/mock-payment?paymentID=${mockPaymentId}&amount=${request.amount}&invoice=${request.merchantInvoiceNumber}`;
      
      const mockResponse: CreatePaymentResponse = {
        statusCode: '0000',
        statusMessage: 'Successful',
        paymentID: mockPaymentId,
        bkashURL: mockBkashUrl,
        callbackURL: callbackUrl,
        successCallbackURL: `${callbackUrl}?paymentID=${mockPaymentId}&status=success`,
        failureCallbackURL: `${callbackUrl}?paymentID=${mockPaymentId}&status=failure`,
        cancelledCallbackURL: `${callbackUrl}?paymentID=${mockPaymentId}&status=cancel`,
        amount: request.amount,
        intent: 'sale',
        currency: 'BDT',
        paymentCreateTime: now,
        transactionStatus: 'Initiated',
        merchantInvoiceNumber: request.merchantInvoiceNumber,
      };
      
      // Save mock payment record to database
      await this.savePaymentRecord({
        orderId: request.orderId,
        paymentId: mockPaymentId,
        amount: parseFloat(request.amount),
        merchantInvoiceNumber: request.merchantInvoiceNumber,
        status: 'INITIATED',
        bkashUrl: mockBkashUrl,
        rawResponse: JSON.stringify({ ...mockResponse, mockMode: true }),
      });
      
      console.log('[bKash MOCK] Mock payment created:', mockPaymentId);
      return mockResponse;
    }
    
    // REAL MODE: Use actual bKash API
    const config = await getStoreCredentials(storeId);
    if (!config) {
      throw new BkashApiError('bKash not configured for store', { 
        statusCode: 'CONFIG_ERROR', 
        statusMessage: `bKash credentials not found for store: ${storeId}` 
      });
    }

    const idToken = await this.getAuthToken(storeId);
    const url = `${config.baseUrl}/tokenized/checkout/create`;

    const requestBody = {
      mode: '0011', // Checkout URL-based mode
      payerReference: request.payerReference || request.orderId,
      callbackURL: config.callbackUrl,
      amount: request.amount,
      currency: 'BDT',
      intent: 'sale',
      merchantInvoiceNumber: request.merchantInvoiceNumber,
      merchantAssociationInfo: request.merchantAssociationInfo,
    };

    console.log('[bKash] Creating payment for store:', storeId, { ...requestBody, callbackURL: '***' });

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': idToken,
        'X-App-Key': config.appKey,
      },
      body: JSON.stringify(requestBody),
    });

    const data = await response.json();

    if (data.statusCode !== '0000') {
      throw new BkashApiError('Create payment failed', data);
    }

    // Save payment record to database
    await this.savePaymentRecord({
      orderId: request.orderId,
      paymentId: data.paymentID,
      amount: parseFloat(request.amount),
      merchantInvoiceNumber: request.merchantInvoiceNumber,
      status: 'INITIATED',
      bkashUrl: data.bkashURL,
      rawResponse: JSON.stringify(data),
    });

    console.log('[bKash] Payment created for store:', storeId, data.paymentID);
    return data;
  }

  /**
   * Execute Payment API - Finalize payment after customer verification
   * POST /tokenized/checkout/execute
   * 
   * Called after successful callback from bKash
   * In MOCK MODE: Returns simulated successful execution
   */
  async executePayment(paymentID: string): Promise<ExecutePaymentResponse> {
    // MOCK MODE: Simulate payment execution
    if (BKASH_MOCK_MODE && paymentID.startsWith('MOCK')) {
      console.log('[bKash MOCK] Executing mock payment:', paymentID);
      
      const mockTrxId = generateMockTrxId();
      const now = new Date().toISOString();
      
      // Get payment record to get amount and metadata
      const paymentRecord = await prisma.paymentAttempt.findFirst({
        where: { bkashPaymentId: paymentID },
      });
      
      // Parse metadata for merchantInvoiceNumber
      let merchantInvoiceNumber = '';
      if (paymentRecord?.metadata) {
        try {
          const metadata = JSON.parse(paymentRecord.metadata);
          merchantInvoiceNumber = metadata.merchantInvoiceNumber || '';
        } catch { /* ignore parse errors */ }
      }
      
      const mockResponse: ExecutePaymentResponse = {
        statusCode: '0000',
        statusMessage: 'Successful',
        paymentID: paymentID,
        payerReference: paymentID,
        customerMsisdn: '01770618575', // Mock test wallet
        trxID: mockTrxId,
        amount: paymentRecord?.amount?.toString() || '0',
        transactionStatus: 'Completed',
        paymentExecuteTime: now,
        currency: 'BDT',
        intent: 'sale',
        merchantInvoiceNumber: merchantInvoiceNumber,
      };
      
      // Update payment record
      await this.updatePaymentRecord(paymentID, {
        status: 'COMPLETED',
        trxId: mockTrxId,
        customerMsisdn: '01770618575',
        payerReference: paymentID,
        executeTime: now,
        rawResponse: JSON.stringify({ ...mockResponse, mockMode: true }),
      });
      
      console.log('[bKash MOCK] Mock payment executed:', mockTrxId);
      return mockResponse;
    }
    
    // REAL MODE: Use actual bKash API
    const idToken = await this.getAuthToken();
    const url = `${this.config.baseUrl}/tokenized/checkout/execute`;

    console.log('[bKash] Executing payment:', paymentID);

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Authorization': idToken,
        'X-App-Key': this.config.appKey,
      },
      body: JSON.stringify({ paymentID }),
    });

    const data = await response.json();

    // Update payment record
    const status = data.transactionStatus === 'Completed' ? 'COMPLETED' : 'FAILED';
    await this.updatePaymentRecord(paymentID, {
      status,
      trxId: data.trxID,
      customerMsisdn: data.customerMsisdn,
      payerReference: data.payerReference,
      executeTime: data.paymentExecuteTime,
      rawResponse: JSON.stringify(data),
    });

    if (data.statusCode !== '0000') {
      throw new BkashApiError('Execute payment failed', data);
    }

    console.log('[bKash] Payment executed:', data.trxID, 'Status:', data.transactionStatus);
    return data;
  }

  /**
   * Query Payment API - Check payment status
   * POST /tokenized/checkout/payment/status
   * In MOCK MODE: Returns mock payment status
   */
  async queryPayment(paymentID: string): Promise<QueryPaymentResponse> {
    // MOCK MODE: Return mock payment status
    if (BKASH_MOCK_MODE && paymentID.startsWith('MOCK')) {
      console.log('[bKash MOCK] Querying mock payment:', paymentID);
      
      // Get payment record from database
      const paymentRecord = await prisma.paymentAttempt.findFirst({
        where: { bkashPaymentId: paymentID },
      });
      
      // Parse metadata for stored transaction info
      let merchantInvoice = '';
      let trxID: string | undefined;
      if (paymentRecord?.metadata) {
        try {
          const metadata = JSON.parse(paymentRecord.metadata);
          merchantInvoice = metadata.merchantInvoiceNumber || '';
          trxID = metadata.trxId || undefined;
        } catch { /* ignore parse errors */ }
      }
      
      const isSucceeded = paymentRecord?.status === 'SUCCEEDED';
      
      const mockResponse: QueryPaymentResponse = {
        statusCode: '0000',
        statusMessage: 'Successful',
        paymentID: paymentID,
        mode: '0011',
        payerReference: paymentID,
        paymentCreateTime: paymentRecord?.createdAt?.toISOString() || new Date().toISOString(),
        paymentExecuteTime: isSucceeded ? new Date().toISOString() : undefined,
        trxID: trxID,
        transactionStatus: isSucceeded ? 'Completed' : 'Initiated',
        amount: paymentRecord?.amount?.toString() || '0',
        currency: 'BDT',
        intent: 'sale',
        merchantInvoice: merchantInvoice,
        userVerificationStatus: 'Completed',
      };
      
      return mockResponse;
    }
    
    // REAL MODE
    const idToken = await this.getAuthToken();
    const url = `${this.config.baseUrl}/tokenized/checkout/payment/status`;

    console.log('[bKash] Querying payment:', paymentID);

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': idToken,
        'X-App-Key': this.config.appKey,
      },
      body: JSON.stringify({ paymentID }),
    });

    const data = await response.json();

    if (data.statusCode !== '0000') {
      throw new BkashApiError('Query payment failed', data);
    }

    return data;
  }

  /**
   * Refund Transaction API - Process full or partial refund
   * POST /v2/tokenized-checkout/refund/payment/transaction
   * 
   * Supports up to 10 partial refunds per transaction
   */
  async refundPayment(request: RefundRequest): Promise<RefundResponse> {
    const idToken = await this.getAuthToken();
    // Note: Refund API uses a different base path
    const url = `${this.config.baseUrl}/v2/tokenized-checkout/refund/payment/transaction`;

    console.log('[bKash] Processing refund:', request.paymentId, 'Amount:', request.refundAmount);

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': idToken,
        'X-App-Key': this.config.appKey,
      },
      body: JSON.stringify({
        paymentId: request.paymentId,
        trxId: request.trxId,
        refundAmount: request.refundAmount,
        sku: request.sku || '',
        reason: request.reason,
      }),
    });

    const data = await response.json();

    if (data.refundTransactionStatus !== 'Completed') {
      throw new BkashApiError('Refund failed', data);
    }

    // Update payment record
    await this.updatePaymentRecord(request.paymentId, {
      refundTrxId: data.refundTrxId,
      refundAmount: parseFloat(request.refundAmount),
      refundStatus: 'COMPLETED',
      refundTime: data.completedTime,
    });

    console.log('[bKash] Refund completed:', data.refundTrxId);
    return data;
  }

  // ============================================================================
  // CALLBACK HANDLING
  // ============================================================================

  /**
   * Process callback from bKash after customer completes payment
   * Called by /api/bkash/callback route
   */
  async handleCallback(params: BkashCallbackParams): Promise<{
    success: boolean;
    orderId?: string;
    paymentData?: ExecutePaymentResponse | QueryPaymentResponse;
    error?: string;
  }> {
    const { paymentID, status } = params;

    console.log('[bKash] Callback received:', { paymentID, status });

    // Find the payment record
    const paymentRecord = await prisma.paymentAttempt.findFirst({
      where: { bkashPaymentId: paymentID },
      include: { order: { select: { id: true, orderNumber: true, storeId: true } } },
    });

    if (!paymentRecord) {
      console.error('[bKash] Payment record not found:', paymentID);
      return { success: false, error: 'Payment record not found' };
    }

    const orderId = paymentRecord.orderId;

    if (status === 'success') {
      try {
        // Execute the payment to finalize
        const executeResponse = await this.executePayment(paymentID);

        if (executeResponse.transactionStatus === 'Completed') {
          // Update order payment status
          await prisma.order.update({
            where: { id: orderId },
            data: {
              paymentStatus: 'PAID',
              status: 'PAID',
              paymentGateway: PaymentGateway.BKASH,
            },
          });

          // Update payment attempt
          await prisma.paymentAttempt.update({
            where: { id: paymentRecord.id },
            data: { status: PaymentAttemptStatus.SUCCEEDED },
          });

          return { success: true, orderId, paymentData: executeResponse };
        } else {
          // Payment failed during execution
          return { success: false, orderId, error: 'Payment execution failed', paymentData: executeResponse };
        }
      } catch (error) {
        console.error('[bKash] Execute payment error:', error);
        
        // Query payment to get current status
        try {
          const queryResponse = await this.queryPayment(paymentID);
          if (queryResponse.transactionStatus === 'Completed') {
            // Payment was actually successful
            await prisma.order.update({
              where: { id: orderId },
              data: { paymentStatus: 'PAID', status: 'PAID', paymentGateway: PaymentGateway.BKASH },
            });
            return { success: true, orderId, paymentData: queryResponse };
          }
        } catch {
          // Query also failed
        }
        
        return { success: false, orderId, error: error instanceof Error ? error.message : 'Unknown error' };
      }
    } else if (status === 'failure') {
      await prisma.paymentAttempt.update({
        where: { id: paymentRecord.id },
        data: { status: PaymentAttemptStatus.FAILED },
      });

      await prisma.order.update({
        where: { id: orderId },
        data: { paymentStatus: 'FAILED', status: 'PAYMENT_FAILED' },
      });

      return { success: false, orderId, error: 'Payment failed by customer' };
    } else if (status === 'cancel') {
      await prisma.paymentAttempt.update({
        where: { id: paymentRecord.id },
        data: { status: PaymentAttemptStatus.FAILED },
      });

      return { success: false, orderId, error: 'Payment cancelled by customer' };
    }

    return { success: false, error: 'Unknown callback status' };
  }

  // ============================================================================
  // DATABASE OPERATIONS
  // ============================================================================

  /**
   * Save initial payment record
   */
  private async savePaymentRecord(data: {
    orderId: string;
    paymentId: string;
    amount: number;
    merchantInvoiceNumber: string;
    status: string;
    bkashUrl?: string;
    rawResponse?: string;
  }): Promise<void> {
    await prisma.paymentAttempt.create({
      data: {
        orderId: data.orderId,
        provider: PaymentGateway.BKASH,
        status: PaymentAttemptStatus.PENDING,
        amount: data.amount,
        currency: 'BDT',
        bkashPaymentId: data.paymentId,
        metadata: JSON.stringify({
          merchantInvoiceNumber: data.merchantInvoiceNumber,
          status: data.status,
          bkashUrl: data.bkashUrl,
          rawResponse: data.rawResponse,
        }),
      },
    });
  }

  /**
   * Update payment record
   */
  private async updatePaymentRecord(paymentId: string, data: {
    status?: string;
    trxId?: string;
    customerMsisdn?: string;
    payerReference?: string;
    executeTime?: string;
    refundTrxId?: string;
    refundAmount?: number;
    refundStatus?: string;
    refundTime?: string;
    rawResponse?: string;
  }): Promise<void> {
    const existing = await prisma.paymentAttempt.findFirst({
      where: { bkashPaymentId: paymentId },
    });

    if (!existing) {
      console.warn('[bKash] Payment record not found for update:', paymentId);
      return;
    }

    const existingMetadata = existing.metadata ? JSON.parse(existing.metadata as string) : {};
    const updatedMetadata = { ...existingMetadata, ...data };

    const updateData: { status?: PaymentAttemptStatus; metadata: string } = {
      metadata: JSON.stringify(updatedMetadata),
    };

    if (data.status === 'COMPLETED') {
      updateData.status = PaymentAttemptStatus.SUCCEEDED;
    } else if (data.status === 'FAILED') {
      updateData.status = PaymentAttemptStatus.FAILED;
    } else if (data.refundStatus === 'COMPLETED') {
      updateData.status = PaymentAttemptStatus.REFUNDED;
    }

    await prisma.paymentAttempt.update({
      where: { id: existing.id },
      data: updateData,
    });
  }

  /**
   * Get payment record by bKash payment ID
   */
  async getPaymentByBkashId(paymentId: string) {
    return prisma.paymentAttempt.findFirst({
      where: { bkashPaymentId: paymentId },
      include: { order: true },
    });
  }

  /**
   * Get payment records for an order
   */
  async getPaymentsByOrder(orderId: string) {
    return prisma.paymentAttempt.findMany({
      where: { orderId, provider: PaymentGateway.BKASH },
      orderBy: { createdAt: 'desc' },
    });
  }
}

// ============================================================================
// ERROR CLASS
// ============================================================================

export class BkashApiError extends Error {
  public statusCode?: string;
  public errorCode?: string;
  public rawResponse: unknown;

  constructor(message: string, response: BkashErrorResponse) {
    super(message);
    this.name = 'BkashApiError';
    this.statusCode = response.statusCode || response.externalCode;
    this.errorCode = response.errorCode || response.internalCode;
    this.rawResponse = response;
  }
}

// ============================================================================
// SINGLETON EXPORT
// ============================================================================

export const bkashService = BkashService.getInstance();
