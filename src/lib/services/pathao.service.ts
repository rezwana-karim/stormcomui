// src/lib/services/pathao.service.ts
// Pathao Courier Service - Bangladesh logistics integration

import { prisma } from '@/lib/prisma';

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

export interface PathaoConfig {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  baseUrl: string; // https://hermes-api.p-stageenv.xyz (sandbox) or https://api-hermes.pathao.com (production)
  storeId: number; // Pathao store ID (pickup location)
}

export interface PathaoAddress {
  name: string;
  phone: string;
  address: string;
  city_id: number;
  zone_id: number;
  area_id: number;
}

export interface CreateConsignmentParams {
  merchant_order_id: string;
  recipient: PathaoAddress;
  item: {
    item_type: 1 | 2 | 3; // 1=Document, 2=Parcel, 3=Fragile
    item_quantity: number;
    item_weight: number; // in kg
    amount_to_collect: number; // COD amount (0 for prepaid)
    item_description: string;
  };
  pickup_store_id: number;
}

export interface ConsignmentResponse {
  consignment_id: string;
  merchant_order_id: string;
  order_status: string;
  tracking_url: string;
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

export interface TrackingInfo {
  status: string;
  statusMessage: string;
  pickupTime: Date | null;
  deliveryTime: Date | null;
  deliveryPerson: { name: string; phone: string } | null;
}

export interface PriceCalculation {
  price: number; // in BDT
  estimatedDays: number;
}

// ============================================================================
// PATHAO SERVICE CLASS
// ============================================================================

export class PathaoService {
  private config: PathaoConfig;
  private accessToken: string | null = null;
  private tokenExpiry: Date | null = null;

  constructor(config: PathaoConfig) {
    this.config = config;
  }

  /**
   * Generate OAuth 2.0 access token with caching
   * Token is cached for 55 minutes (1 hour expiry with 5-minute buffer)
   */
  async authenticate(): Promise<string> {
    // Check cached token
    if (this.accessToken && this.tokenExpiry && new Date() < this.tokenExpiry) {
      return this.accessToken;
    }

    try {
      const response = await fetch(`${this.config.baseUrl}/api/v1/issue-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: this.config.clientId,
          client_secret: this.config.clientSecret,
          grant_type: 'refresh_token',
          refresh_token: this.config.refreshToken,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Pathao authentication failed: ${response.statusText} - ${errorText}`);
      }

      const data = await response.json();
      this.accessToken = data.access_token;
      // Cache token for 55 minutes (5 minutes before 1-hour expiry)
      this.tokenExpiry = new Date(Date.now() + 55 * 60 * 1000);

      if (!this.accessToken) {
        throw new Error('No access token returned from Pathao');
      }

      return this.accessToken;
    } catch (error) {
      console.error('Pathao authentication error:', error);
      throw error;
    }
  }

  /**
   * Get list of cities
   */
  async getCities(): Promise<PathaoCity[]> {
    const token = await this.authenticate();

    const response = await fetch(`${this.config.baseUrl}/api/v1/cities`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to fetch cities: ${response.statusText} - ${errorText}`);
    }

    const data = await response.json();
    return data.data.cities;
  }

  /**
   * Get zones for a city
   */
  async getZones(cityId: number): Promise<PathaoZone[]> {
    const token = await this.authenticate();

    const response = await fetch(`${this.config.baseUrl}/api/v1/cities/${cityId}/zones`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to fetch zones: ${response.statusText} - ${errorText}`);
    }

    const data = await response.json();
    return data.data.zones;
  }

  /**
   * Get areas for a zone
   */
  async getAreas(zoneId: number): Promise<PathaoArea[]> {
    const token = await this.authenticate();

    const response = await fetch(`${this.config.baseUrl}/api/v1/zones/${zoneId}/areas`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to fetch areas: ${response.statusText} - ${errorText}`);
    }

    const data = await response.json();
    return data.data.areas;
  }

  /**
   * Calculate delivery price
   */
  async calculatePrice(params: {
    storeId: number;
    itemType: 1 | 2 | 3;
    deliveryType: 48 | 12; // 48=Normal, 12=On-demand
    itemWeight: number;
    recipientCity: number;
    recipientZone: number;
  }): Promise<PriceCalculation> {
    const token = await this.authenticate();

    const response = await fetch(`${this.config.baseUrl}/api/v1/merchant/price-plan`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        store_id: params.storeId,
        item_type: params.itemType,
        delivery_type: params.deliveryType,
        item_weight: params.itemWeight,
        recipient_city: params.recipientCity,
        recipient_zone: params.recipientZone,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to calculate price: ${response.statusText} - ${errorText}`);
    }

    const data = await response.json();

    return {
      price: data.data.price, // in BDT
      estimatedDays: data.data.estimated_delivery_days || 3,
    };
  }

  /**
   * Create consignment (parcel)
   */
  async createConsignment(params: CreateConsignmentParams): Promise<ConsignmentResponse> {
    const token = await this.authenticate();

    const response = await fetch(`${this.config.baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        store_id: params.pickup_store_id,
        merchant_order_id: params.merchant_order_id,
        recipient_name: params.recipient.name,
        recipient_phone: params.recipient.phone,
        recipient_address: params.recipient.address,
        recipient_city: params.recipient.city_id,
        recipient_zone: params.recipient.zone_id,
        recipient_area: params.recipient.area_id,
        delivery_type: 48, // Normal delivery
        item_type: params.item.item_type,
        item_quantity: params.item.item_quantity,
        item_weight: params.item.item_weight,
        amount_to_collect: params.item.amount_to_collect,
        item_description: params.item.item_description,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage = 'Failed to create consignment';
      
      try {
        const error = JSON.parse(errorText);
        errorMessage = error.message || errorMessage;
      } catch {
        errorMessage = `${errorMessage}: ${response.statusText} - ${errorText}`;
      }
      
      throw new Error(errorMessage);
    }

    const data = await response.json();

    return {
      consignment_id: data.data.consignment_id,
      merchant_order_id: data.data.merchant_order_id,
      order_status: data.data.order_status,
      tracking_url: `https://pathao.com/track/${data.data.consignment_id}`,
    };
  }

  /**
   * Track consignment
   */
  async trackConsignment(consignmentId: string): Promise<TrackingInfo> {
    const token = await this.authenticate();

    const response = await fetch(`${this.config.baseUrl}/api/v1/orders/${consignmentId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to track consignment: ${response.statusText} - ${errorText}`);
    }

    const data = await response.json();
    const order = data.data;

    return {
      status: order.order_status,
      statusMessage: order.order_status_message || order.order_status,
      pickupTime: order.pickup_time ? new Date(order.pickup_time) : null,
      deliveryTime: order.delivery_time ? new Date(order.delivery_time) : null,
      deliveryPerson: order.rider
        ? { name: order.rider.name, phone: order.rider.phone }
        : null,
    };
  }

  /**
   * Generate shipping label PDF
   */
  async getShippingLabel(consignmentId: string): Promise<Buffer> {
    const token = await this.authenticate();

    const response = await fetch(
      `${this.config.baseUrl}/api/v1/orders/${consignmentId}/label`,
      { headers: { Authorization: `Bearer ${token}` } }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to get shipping label: ${response.statusText} - ${errorText}`);
    }

    return Buffer.from(await response.arrayBuffer());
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
  if (!pathaoInstances.has(organizationId)) {
    // Fetch store configuration from database
    const store = await prisma.store.findFirst({
      where: { organizationId },
      select: {
        pathaoClientId: true,
        pathaoClientSecret: true,
        pathaoRefreshToken: true,
        pathaoStoreId: true,
        pathaoMode: true,
      },
    });

    if (!store?.pathaoClientId || !store?.pathaoClientSecret || !store?.pathaoRefreshToken || !store?.pathaoStoreId) {
      throw new Error('Pathao credentials not configured for this organization');
    }

    const config: PathaoConfig = {
      clientId: store.pathaoClientId,
      clientSecret: store.pathaoClientSecret,
      refreshToken: store.pathaoRefreshToken,
      storeId: store.pathaoStoreId,
      baseUrl:
        store.pathaoMode === 'production'
          ? 'https://api-hermes.pathao.com'
          : 'https://hermes-api.p-stageenv.xyz',
    };

    pathaoInstances.set(organizationId, new PathaoService(config));
  }

  return pathaoInstances.get(organizationId)!;
}

/**
 * Clear cached instance (useful for testing or credential updates)
 */
export function clearPathaoInstance(organizationId: string): void {
  pathaoInstances.delete(organizationId);
}
