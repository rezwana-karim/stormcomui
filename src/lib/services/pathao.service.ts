// src/lib/services/pathao.service.ts
// Pathao Courier Service - Bangladesh logistics integration
// Production-ready implementation with password grant OAuth2

import { prisma } from '@/lib/prisma';

// ============================================================================
// CONSTANTS
// ============================================================================

export const PATHAO_SANDBOX_URL = 'https://courier-api-sandbox.pathao.com';
export const PATHAO_PRODUCTION_URL = 'https://api-hermes.pathao.com';

// Delivery types
export const DELIVERY_TYPE = {
  NORMAL: 48, // 48 hours delivery
  ON_DEMAND: 12, // Same day delivery
} as const;

// Item types
export const ITEM_TYPE = {
  DOCUMENT: 1,
  PARCEL: 2,
  FRAGILE: 3,
} as const;

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

export interface PathaoConfig {
  clientId: string;
  clientSecret: string;
  username: string;
  password: string;
  baseUrl: string;
  storeId?: number;
  storeName?: string;
  // Token management
  accessToken?: string | null;
  refreshToken?: string | null;
  tokenExpiry?: Date | null;
  // Callbacks
  onTokenRefresh?: (tokens: { accessToken: string; refreshToken: string; expiresAt: Date }) => Promise<void>;
}

export interface PathaoAddress {
  name: string;
  phone: string;
  address: string;
  city_id: number;
  zone_id: number;
  area_id: number;
}

export interface CreateOrderParams {
  merchant_order_id?: string; // Optional: merchant order info/tracking id
  recipient_name: string; // Required: 3-100 characters
  recipient_phone: string; // Required: 11 characters (Bangladesh phone)
  recipient_secondary_phone?: string; // Optional: 11 characters
  recipient_address: string; // Required: 10-220 characters
  recipient_city?: number; // Optional: Auto-populated from address if not provided
  recipient_zone?: number; // Optional: Auto-populated from address if not provided
  recipient_area?: number; // Optional: Auto-populated from address if not provided
  delivery_type: typeof DELIVERY_TYPE[keyof typeof DELIVERY_TYPE]; // Required: 48=Normal, 12=On-Demand
  item_type: typeof ITEM_TYPE[keyof typeof ITEM_TYPE]; // Required: 1=Document, 2=Parcel
  special_instruction?: string; // Optional: Any special delivery instructions
  item_quantity: number; // Required: Quantity of parcels
  item_weight: number; // Required: 0.5-10 kg
  amount_to_collect: number; // Required: COD amount (0 for non-COD)
  item_description?: string; // Optional: Description of parcel contents
}

export interface OrderResponse {
  consignment_id: string;
  merchant_order_id: string;
  order_status: string;
  delivery_fee: number;
}

export interface PathaoCity {
  city_id: number;
  city_name: string;
}

export interface PathaoZone {
  zone_id: number;
  zone_name: string;
}

export interface PathaoArea {
  area_id: number;
  area_name: string;
}

export interface PathaoStore {
  store_id: number;
  store_name: string;
  store_address: string;
  city_id: number;
  zone_id: number;
  hub_id: number;
  is_active: number;
}

export interface TrackingInfo {
  consignment_id: string;
  order_status: string;
  order_status_slug: string;
  invoice_id: string;
  recipient_name: string;
  recipient_phone: string;
  recipient_address: string;
  recipient_city: number;
  recipient_zone: number;
  amount_to_collect: number;
  delivery_fee: number;
  created_at: string;
  updated_at: string;
  picked_at?: string;
  delivered_at?: string;
}

export interface PriceCalculation {
  price: number;
  discount: number;
  promo_discount: number;
  cod_charge: number;
  additional_charge: number;
  delivery_charge: number;
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

// ============================================================================
// PATHAO SERVICE CLASS
// ============================================================================

export class PathaoService {
  private config: PathaoConfig;
  private accessToken: string | null = null;
  private refreshToken: string | null = null;
  private tokenExpiry: Date | null = null;

  constructor(config: PathaoConfig) {
    this.config = config;
    this.accessToken = config.accessToken || null;
    this.refreshToken = config.refreshToken || null;
    this.tokenExpiry = config.tokenExpiry || null;
  }

  // --------------------------------------------------------------------------
  // AUTHENTICATION
  // --------------------------------------------------------------------------

  /**
   * Authenticate using password grant (initial login)
   */
  async authenticateWithPassword(): Promise<AuthTokens> {
    try {
      const response = await fetch(`${this.config.baseUrl}/aladdin/api/v1/issue-token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          client_id: this.config.clientId,
          client_secret: this.config.clientSecret,
          username: this.config.username,
          password: this.config.password,
          grant_type: 'password',
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Pathao authentication failed: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      
      if (!data.access_token) {
        throw new Error('No access token returned from Pathao');
      }

      // Store tokens
      this.accessToken = data.access_token;
      this.refreshToken = data.refresh_token;
      this.tokenExpiry = new Date(Date.now() + (data.expires_in - 300) * 1000); // 5 min buffer

      // Callback for token persistence
      if (this.config.onTokenRefresh && this.accessToken && this.refreshToken) {
        await this.config.onTokenRefresh({
          accessToken: this.accessToken,
          refreshToken: this.refreshToken,
          expiresAt: this.tokenExpiry,
        });
      }

      return data;
    } catch (error) {
      console.error('Pathao password authentication error:', error);
      throw error;
    }
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshAccessToken(): Promise<AuthTokens> {
    if (!this.refreshToken) {
      throw new Error('No refresh token available');
    }

    try {
      const response = await fetch(`${this.config.baseUrl}/aladdin/api/v1/issue-token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          client_id: this.config.clientId,
          client_secret: this.config.clientSecret,
          refresh_token: this.refreshToken,
          grant_type: 'refresh_token',
        }),
      });

      if (!response.ok) {
        // If refresh fails, try password auth
        console.warn('Refresh token expired, attempting password auth...');
        return await this.authenticateWithPassword();
      }

      const data = await response.json();
      
      if (!data.access_token) {
        throw new Error('No access token returned from refresh');
      }

      // Store tokens
      this.accessToken = data.access_token;
      if (data.refresh_token) {
        this.refreshToken = data.refresh_token;
      }
      this.tokenExpiry = new Date(Date.now() + (data.expires_in - 300) * 1000);

      // Callback for token persistence
      if (this.config.onTokenRefresh && this.accessToken && this.refreshToken) {
        await this.config.onTokenRefresh({
          accessToken: this.accessToken,
          refreshToken: this.refreshToken,
          expiresAt: this.tokenExpiry,
        });
      }

      return data;
    } catch (error) {
      console.error('Token refresh error:', error);
      // Fall back to password auth
      return await this.authenticateWithPassword();
    }
  }

  /**
   * Get valid access token (with auto-refresh)
   */
  async getAccessToken(): Promise<string> {
    // Check if token is still valid
    if (this.accessToken && this.tokenExpiry && new Date() < this.tokenExpiry) {
      return this.accessToken;
    }

    // Try to refresh token
    if (this.refreshToken) {
      await this.refreshAccessToken();
    } else {
      await this.authenticateWithPassword();
    }

    if (!this.accessToken) {
      throw new Error('Failed to obtain access token');
    }

    return this.accessToken;
  }

  /**
   * Test connection and credentials
   */
  async testConnection(): Promise<{ success: boolean; message: string; stores?: PathaoStore[] }> {
    try {
      await this.authenticateWithPassword();
      const stores = await this.getStores();
      return {
        success: true,
        message: `Connected successfully! Found ${stores.length} pickup store(s).`,
        stores,
      };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Connection failed',
      };
    }
  }

  // --------------------------------------------------------------------------
  // LOCATION APIs
  // --------------------------------------------------------------------------

  /**
   * Get list of cities
   * Official endpoint: /aladdin/api/v1/city-list
   */
  async getCities(): Promise<PathaoCity[]> {
    const token = await this.getAccessToken();

    const response = await fetch(`${this.config.baseUrl}/aladdin/api/v1/city-list`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to fetch cities: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    return data.data?.data || [];
  }

  /**
   * Get zones for a city
   * Official endpoint: /aladdin/api/v1/cities/{city_id}/zone-list
   */
  async getZones(cityId: number): Promise<PathaoZone[]> {
    const token = await this.getAccessToken();

    const response = await fetch(`${this.config.baseUrl}/aladdin/api/v1/cities/${cityId}/zone-list`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to fetch zones: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    return data.data?.data || [];
  }

  /**
   * Get areas for a zone
   * Official endpoint: /aladdin/api/v1/zones/{zone_id}/area-list
   */
  async getAreas(zoneId: number): Promise<PathaoArea[]> {
    const token = await this.getAccessToken();

    const response = await fetch(`${this.config.baseUrl}/aladdin/api/v1/zones/${zoneId}/area-list`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to fetch areas: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    return data.data?.data || [];
  }

  // --------------------------------------------------------------------------
  // STORE APIs
  // --------------------------------------------------------------------------

  /**
   * Get merchant's pickup stores
   * Official endpoint: /aladdin/api/v1/stores (GET)
   */
  async getStores(): Promise<PathaoStore[]> {
    const token = await this.getAccessToken();

    const response = await fetch(`${this.config.baseUrl}/aladdin/api/v1/stores`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to fetch stores: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    return data.data?.data || [];
  }

  /**
   * Create a new pickup store
   * Official endpoint: /aladdin/api/v1/stores (POST)
   */
  async createStore(params: {
    name: string;
    contact_name: string;
    contact_number: string;
    secondary_contact?: string;
    otp_number?: string;
    address: string;
    city_id: number;
    zone_id: number;
    area_id: number;
  }): Promise<PathaoStore> {
    const token = await this.getAccessToken();

    const response = await fetch(`${this.config.baseUrl}/aladdin/api/v1/stores`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(params),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to create store: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    return data.data;
  }

  // --------------------------------------------------------------------------
  // PRICING APIs
  // --------------------------------------------------------------------------

  /**
   * Calculate delivery price
   */
  /**
   * Calculate delivery price
   * Official endpoint: /aladdin/api/v1/merchant/price-plan (POST)
   */
  async calculatePrice(params: {
    store_id: number;
    item_type: typeof ITEM_TYPE[keyof typeof ITEM_TYPE];
    delivery_type: typeof DELIVERY_TYPE[keyof typeof DELIVERY_TYPE];
    item_weight: number;
    recipient_city: number;
    recipient_zone: number;
  }): Promise<PriceCalculation> {
    const token = await this.getAccessToken();

    const response = await fetch(`${this.config.baseUrl}/aladdin/api/v1/merchant/price-plan`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'Accept': 'application/json',
      },
      body: JSON.stringify(params),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to calculate price: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    return data.data;
  }

  // --------------------------------------------------------------------------
  // ORDER APIs
  // --------------------------------------------------------------------------

  /**
   * Create a new order/consignment
   * Official endpoint: /aladdin/api/v1/orders (POST)
   */
  async createOrder(params: CreateOrderParams): Promise<OrderResponse> {
    const token = await this.getAccessToken();
    
    if (!this.config.storeId) {
      throw new Error('Pathao store ID not configured');
    }

    // Filter out undefined values to avoid sending them to API
    const filteredParams = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== undefined)
    );

    const orderData = {
      store_id: this.config.storeId,
      ...filteredParams,
    };

    console.log('Pathao order data:', JSON.stringify(orderData, null, 2));

    const response = await fetch(`${this.config.baseUrl}/aladdin/api/v1/orders`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(orderData),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Pathao API error response:', errorText);
      let errorMessage = 'Failed to create order';
      
      try {
        const error = JSON.parse(errorText);
        // Extract detailed error messages from Pathao validation errors
        if (error.errors && typeof error.errors === 'object') {
          const fieldErrors = Object.entries(error.errors)
            .map(([field, messages]) => `${field}: ${Array.isArray(messages) ? messages.join(', ') : messages}`)
            .join('; ');
          errorMessage = fieldErrors || error.message || errorMessage;
        } else {
          errorMessage = error.message || error.errors?.[0]?.message || errorMessage;
        }
      } catch {
        errorMessage = `${errorMessage}: ${response.status} - ${errorText}`;
      }
      
      throw new Error(errorMessage);
    }

    const data = await response.json();
    return data.data;
  }

  /**
   * Bulk create orders
   * Official endpoint: /aladdin/api/v1/orders/bulk (POST)
   */
  async createBulkOrders(orders: CreateOrderParams[]): Promise<OrderResponse[]> {
    const token = await this.getAccessToken();
    
    if (!this.config.storeId) {
      throw new Error('Pathao store ID not configured');
    }

    const ordersData = orders.map(order => ({
      store_id: this.config.storeId,
      ...order,
    }));

    const response = await fetch(`${this.config.baseUrl}/aladdin/api/v1/orders/bulk`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'Accept': 'application/json',
      },
      body: JSON.stringify({ orders: ordersData }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to create bulk orders: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    return data.data;
  }

  /**
   * Get order details/short info
   * Official endpoint: /aladdin/api/v1/orders/{consignment_id}/info (GET)
   */
  async getOrderInfo(consignmentId: string): Promise<TrackingInfo> {
    const token = await this.getAccessToken();

    const response = await fetch(`${this.config.baseUrl}/aladdin/api/v1/orders/${consignmentId}/info`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to get order info: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    return data.data;
  }

  /**
   * Track order status
   */
  async trackOrder(consignmentId: string): Promise<TrackingInfo> {
    return this.getOrderInfo(consignmentId);
  }

  // --------------------------------------------------------------------------
  // HELPER METHODS
  // --------------------------------------------------------------------------

  /**
   * Get config for current service instance
   */
  getConfig(): PathaoConfig {
    return { ...this.config };
  }

  /**
   * Update store ID
   */
  setStoreId(storeId: number, storeName?: string): void {
    this.config.storeId = storeId;
    if (storeName) {
      this.config.storeName = storeName;
    }
  }
}

// ============================================================================
// SINGLETON FACTORY (Multi-Tenant Support)
// ============================================================================

const pathaoInstances = new Map<string, PathaoService>();

/**
 * Get Pathao service instance for a specific organization
 * Implements singleton pattern with multi-tenant support
 */
export async function getPathaoService(organizationId: string): Promise<PathaoService> {
  // Check if we have a cached instance
  if (pathaoInstances.has(organizationId)) {
    return pathaoInstances.get(organizationId)!;
  }

  // Fetch store configuration from database
  const store = await prisma.Store.findFirst({
    where: { organizationId },
    select: {
      id: true,
      pathaoClientId: true,
      pathaoClientSecret: true,
      pathaoUsername: true,
      pathaoPassword: true,
      pathaoRefreshToken: true,
      pathaoAccessToken: true,
      pathaoTokenExpiry: true,
      pathaoStoreId: true,
      pathaoStoreName: true,
      pathaoMode: true,
      pathaoEnabled: true,
    },
  });

  if (!store) {
    throw new Error('Store not found for this organization');
  }

  if (!store.pathaoEnabled) {
    throw new Error('Pathao integration is not enabled for this store');
  }

  if (!store.pathaoClientId || !store.pathaoClientSecret) {
    throw new Error('Pathao credentials not configured for this store');
  }

  if (!store.pathaoUsername || !store.pathaoPassword) {
    throw new Error('Pathao username/password not configured for this store');
  }

  const storeId = store.id;

  const config: PathaoConfig = {
    clientId: store.pathaoClientId,
    clientSecret: store.pathaoClientSecret,
    username: store.pathaoUsername,
    password: store.pathaoPassword,
    baseUrl: store.pathaoMode === 'production' ? PATHAO_PRODUCTION_URL : PATHAO_SANDBOX_URL,
    storeId: store.pathaoStoreId || undefined,
    storeName: store.pathaoStoreName || undefined,
    accessToken: store.pathaoAccessToken,
    refreshToken: store.pathaoRefreshToken,
    tokenExpiry: store.pathaoTokenExpiry,
    // Token persistence callback
    onTokenRefresh: async (tokens) => {
      await prisma.Store.update({
        where: { id: storeId },
        data: {
          pathaoAccessToken: tokens.accessToken,
          pathaoRefreshToken: tokens.refreshToken,
          pathaoTokenExpiry: tokens.expiresAt,
        },
      });
    },
  };

  const service = new PathaoService(config);
  pathaoInstances.set(organizationId, service);

  return service;
}

/**
 * Get Pathao service by store ID
 * This properly loads the specific store's Pathao configuration
 */
export async function getPathaoServiceByStoreId(storeId: string): Promise<PathaoService> {
  // Check if we have a cached instance for this store
  const cacheKey = `store_${storeId}`;
  if (pathaoInstances.has(cacheKey)) {
    return pathaoInstances.get(cacheKey)!;
  }

  // Fetch store configuration from database
  const store = await prisma.Store.findUnique({
    where: { id: storeId },
    select: {
      id: true,
      organizationId: true,
      pathaoClientId: true,
      pathaoClientSecret: true,
      pathaoUsername: true,
      pathaoPassword: true,
      pathaoRefreshToken: true,
      pathaoAccessToken: true,
      pathaoTokenExpiry: true,
      pathaoStoreId: true,
      pathaoStoreName: true,
      pathaoMode: true,
      pathaoEnabled: true,
    },
  });

  if (!store) {
    throw new Error('Store not found');
  }

  if (!store.pathaoEnabled) {
    throw new Error('Pathao integration is not enabled for this store');
  }

  if (!store.pathaoClientId || !store.pathaoClientSecret) {
    throw new Error('Pathao credentials not configured for this store');
  }

  if (!store.pathaoUsername || !store.pathaoPassword) {
    throw new Error('Pathao username/password not configured for this store');
  }

  const config: PathaoConfig = {
    clientId: store.pathaoClientId,
    clientSecret: store.pathaoClientSecret,
    username: store.pathaoUsername,
    password: store.pathaoPassword,
    baseUrl: store.pathaoMode === 'production' ? PATHAO_PRODUCTION_URL : PATHAO_SANDBOX_URL,
    storeId: store.pathaoStoreId || undefined,
    storeName: store.pathaoStoreName || undefined,
    accessToken: store.pathaoAccessToken,
    refreshToken: store.pathaoRefreshToken,
    tokenExpiry: store.pathaoTokenExpiry,
    // Token persistence callback
    onTokenRefresh: async (tokens) => {
      await prisma.Store.update({
        where: { id: storeId },
        data: {
          pathaoAccessToken: tokens.accessToken,
          pathaoRefreshToken: tokens.refreshToken,
          pathaoTokenExpiry: tokens.expiresAt,
        },
      });
    },
  };

  const service = new PathaoService(config);
  pathaoInstances.set(cacheKey, service);

  return service;
}

/**
 * Clear cached instance (useful for testing or credential updates)
 */
export function clearPathaoInstance(organizationId: string): void {
  pathaoInstances.delete(organizationId);
}

/**
 * Clear all cached instances
 */
export function clearAllPathaoInstances(): void {
  pathaoInstances.clear();
}

/**
 * Create a temporary Pathao service for testing credentials
 */
export function createTestPathaoService(config: {
  clientId: string;
  clientSecret: string;
  username: string;
  password: string;
  mode: 'sandbox' | 'production';
}): PathaoService {
  return new PathaoService({
    clientId: config.clientId,
    clientSecret: config.clientSecret,
    username: config.username,
    password: config.password,
    baseUrl: config.mode === 'production' ? PATHAO_PRODUCTION_URL : PATHAO_SANDBOX_URL,
  });
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Map internal order status to Pathao status
 */
export function mapOrderStatusToPathao(status: string): string {
  const statusMap: Record<string, string> = {
    'PENDING': 'Pending',
    'PROCESSING': 'Pickup_Requested',
    'SHIPPED': 'Picked',
    'IN_TRANSIT': 'In_Transit',
    'OUT_FOR_DELIVERY': 'Delivery_In_Progress',
    'DELIVERED': 'Delivered',
    'FAILED': 'Delivery_Failed',
    'RETURNED': 'Returned',
    'CANCELLED': 'Cancelled',
  };
  return statusMap[status] || status;
}

/**
 * Map Pathao status to internal order status
 */
export function mapPathaoStatusToOrder(pathaoStatus: string): string {
  const statusMap: Record<string, string> = {
    'Pending': 'PENDING',
    'Pickup_Requested': 'PROCESSING',
    'Picked': 'SHIPPED',
    'Picked_Delivered': 'SHIPPED',
    'At_The_Sorting_Hub': 'IN_TRANSIT',
    'In_Transit': 'IN_TRANSIT',
    'Delivery_In_Progress': 'OUT_FOR_DELIVERY',
    'Delivered': 'DELIVERED',
    'Partial_Delivery': 'DELIVERED',
    'Delivery_Failed': 'FAILED',
    'On_Hold': 'PROCESSING',
    'Return': 'RETURNED',
    'Return_Returned': 'RETURNED',
    'Exchange': 'PROCESSING',
    'Payment_Invoice': 'DELIVERED',
    'Cancelled': 'CANCELLED',
  };
  return statusMap[pathaoStatus] || 'PENDING';
}

/**
 * Get estimated delivery days based on city
 */
export function getEstimatedDeliveryDays(
  fromCityId: number,
  toCityId: number,
  deliveryType: typeof DELIVERY_TYPE[keyof typeof DELIVERY_TYPE]
): number {
  // Same city (Dhaka = 1)
  if (fromCityId === toCityId && toCityId === 1) {
    return deliveryType === DELIVERY_TYPE.ON_DEMAND ? 1 : 2;
  }
  // Same city (other metros)
  if (fromCityId === toCityId) {
    return 2;
  }
  // Inter-city
  return deliveryType === DELIVERY_TYPE.ON_DEMAND ? 2 : 3;
}

