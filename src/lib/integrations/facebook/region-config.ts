/**
 * Meta/Facebook Commerce Regional Configuration
 * 
 * This module provides region-specific configuration for Facebook Commerce features.
 * Facebook Shops and Instagram Shopping are NOT available in all countries.
 * 
 * Key regions where Commerce is NOT available:
 * - Bangladesh (BD)
 * - Pakistan (PK)
 * - Most of South Asia
 * - Most of Africa
 * - Many Middle Eastern countries
 * 
 * @see docs/integrations/facebook/META_COMMERCE_REGIONAL_AVAILABILITY.md
 */

export interface RegionConfig {
  /** ISO 3166-1 alpha-2 country code */
  countryCode: string;
  
  /** Country display name */
  countryName: string;
  
  /** Facebook Shop storefront available */
  shopEnabled: boolean;
  
  /** Instagram Shopping tags available */
  instagramShoppingEnabled: boolean;
  
  /** Native checkout on Facebook/Instagram available */
  checkoutEnabled: boolean;
  
  /** Meta Pixel available */
  pixelEnabled: boolean;
  
  /** Conversions API available */
  conversionsApiEnabled: boolean;
  
  /** Product Catalogs available (for Dynamic Ads, not Shop) */
  catalogForAdsEnabled: boolean;
  
  /** Messenger API available */
  messengerEnabled: boolean;
  
  /** WhatsApp Business API available */
  whatsappEnabled: boolean;
  
  /** Local currency code */
  currency: string;
  
  /** Recommended integration strategy */
  recommendedStrategy: 'full_commerce' | 'offsite_commerce' | 'marketing_only' | 'messaging_first';
  
  /** Human-readable explanation */
  strategyDescription: string;
}

/**
 * Detailed region configurations
 * 
 * Note: This is not exhaustive. For countries not listed,
 * the default assumption is "messaging_first" strategy.
 */
export const REGION_CONFIGS: Record<string, RegionConfig> = {
  // ============================================
  // FULL COMMERCE (with native checkout)
  // ============================================
  US: {
    countryCode: 'US',
    countryName: 'United States',
    shopEnabled: true,
    instagramShoppingEnabled: true,
    checkoutEnabled: true,
    pixelEnabled: true,
    conversionsApiEnabled: true,
    catalogForAdsEnabled: true,
    messengerEnabled: true,
    whatsappEnabled: true,
    currency: 'USD',
    recommendedStrategy: 'full_commerce',
    strategyDescription: 'Full Facebook/Instagram Commerce with native checkout',
  },

  // ============================================
  // OFFSITE COMMERCE (shop enabled, checkout on own site)
  // ============================================
  GB: {
    countryCode: 'GB',
    countryName: 'United Kingdom',
    shopEnabled: true,
    instagramShoppingEnabled: true,
    checkoutEnabled: false,
    pixelEnabled: true,
    conversionsApiEnabled: true,
    catalogForAdsEnabled: true,
    messengerEnabled: true,
    whatsappEnabled: true,
    currency: 'GBP',
    recommendedStrategy: 'offsite_commerce',
    strategyDescription: 'Facebook Shop with checkout on your website',
  },
  
  DE: {
    countryCode: 'DE',
    countryName: 'Germany',
    shopEnabled: true,
    instagramShoppingEnabled: true,
    checkoutEnabled: false,
    pixelEnabled: true,
    conversionsApiEnabled: true,
    catalogForAdsEnabled: true,
    messengerEnabled: true,
    whatsappEnabled: true,
    currency: 'EUR',
    recommendedStrategy: 'offsite_commerce',
    strategyDescription: 'Facebook Shop with checkout on your website',
  },

  AU: {
    countryCode: 'AU',
    countryName: 'Australia',
    shopEnabled: true,
    instagramShoppingEnabled: true,
    checkoutEnabled: false,
    pixelEnabled: true,
    conversionsApiEnabled: true,
    catalogForAdsEnabled: true,
    messengerEnabled: true,
    whatsappEnabled: true,
    currency: 'AUD',
    recommendedStrategy: 'offsite_commerce',
    strategyDescription: 'Facebook Shop with checkout on your website',
  },

  SG: {
    countryCode: 'SG',
    countryName: 'Singapore',
    shopEnabled: true,
    instagramShoppingEnabled: true,
    checkoutEnabled: false,
    pixelEnabled: true,
    conversionsApiEnabled: true,
    catalogForAdsEnabled: true,
    messengerEnabled: true,
    whatsappEnabled: true,
    currency: 'SGD',
    recommendedStrategy: 'offsite_commerce',
    strategyDescription: 'Facebook Shop with checkout on your website',
  },

  MY: {
    countryCode: 'MY',
    countryName: 'Malaysia',
    shopEnabled: true,
    instagramShoppingEnabled: true,
    checkoutEnabled: false,
    pixelEnabled: true,
    conversionsApiEnabled: true,
    catalogForAdsEnabled: true,
    messengerEnabled: true,
    whatsappEnabled: true,
    currency: 'MYR',
    recommendedStrategy: 'offsite_commerce',
    strategyDescription: 'Facebook Shop with checkout on your website',
  },

  TH: {
    countryCode: 'TH',
    countryName: 'Thailand',
    shopEnabled: true,
    instagramShoppingEnabled: true,
    checkoutEnabled: false,
    pixelEnabled: true,
    conversionsApiEnabled: true,
    catalogForAdsEnabled: true,
    messengerEnabled: true,
    whatsappEnabled: true,
    currency: 'THB',
    recommendedStrategy: 'offsite_commerce',
    strategyDescription: 'Facebook Shop with checkout on your website',
  },

  ID: {
    countryCode: 'ID',
    countryName: 'Indonesia',
    shopEnabled: true,
    instagramShoppingEnabled: true,
    checkoutEnabled: false,
    pixelEnabled: true,
    conversionsApiEnabled: true,
    catalogForAdsEnabled: true,
    messengerEnabled: true,
    whatsappEnabled: true,
    currency: 'IDR',
    recommendedStrategy: 'offsite_commerce',
    strategyDescription: 'Facebook Shop with checkout on your website',
  },

  PH: {
    countryCode: 'PH',
    countryName: 'Philippines',
    shopEnabled: true,
    instagramShoppingEnabled: true,
    checkoutEnabled: false,
    pixelEnabled: true,
    conversionsApiEnabled: true,
    catalogForAdsEnabled: true,
    messengerEnabled: true,
    whatsappEnabled: true,
    currency: 'PHP',
    recommendedStrategy: 'offsite_commerce',
    strategyDescription: 'Facebook Shop with checkout on your website',
  },

  VN: {
    countryCode: 'VN',
    countryName: 'Vietnam',
    shopEnabled: true,
    instagramShoppingEnabled: true,
    checkoutEnabled: false,
    pixelEnabled: true,
    conversionsApiEnabled: true,
    catalogForAdsEnabled: true,
    messengerEnabled: true,
    whatsappEnabled: true,
    currency: 'VND',
    recommendedStrategy: 'offsite_commerce',
    strategyDescription: 'Facebook Shop with checkout on your website',
  },

  // ============================================
  // MESSAGING FIRST (No Shop, Marketing + Messaging only)
  // ============================================
  BD: {
    countryCode: 'BD',
    countryName: 'Bangladesh',
    shopEnabled: false,
    instagramShoppingEnabled: false,
    checkoutEnabled: false,
    pixelEnabled: true,
    conversionsApiEnabled: true,
    catalogForAdsEnabled: true, // For Dynamic Ads only
    messengerEnabled: true,
    whatsappEnabled: true,
    currency: 'BDT',
    recommendedStrategy: 'messaging_first',
    strategyDescription: 'Marketing (Pixel, CAPI, Dynamic Ads) + Messaging (Messenger, WhatsApp). No Facebook Shop.',
  },

  IN: {
    countryCode: 'IN',
    countryName: 'India',
    shopEnabled: false, // Very limited
    instagramShoppingEnabled: false,
    checkoutEnabled: false,
    pixelEnabled: true,
    conversionsApiEnabled: true,
    catalogForAdsEnabled: true,
    messengerEnabled: true,
    whatsappEnabled: true,
    currency: 'INR',
    recommendedStrategy: 'messaging_first',
    strategyDescription: 'Marketing (Pixel, CAPI, Dynamic Ads) + Messaging (WhatsApp preferred). Limited Shop.',
  },

  PK: {
    countryCode: 'PK',
    countryName: 'Pakistan',
    shopEnabled: false,
    instagramShoppingEnabled: false,
    checkoutEnabled: false,
    pixelEnabled: true,
    conversionsApiEnabled: true,
    catalogForAdsEnabled: true,
    messengerEnabled: true,
    whatsappEnabled: true,
    currency: 'PKR',
    recommendedStrategy: 'messaging_first',
    strategyDescription: 'Marketing (Pixel, CAPI, Dynamic Ads) + Messaging (Messenger, WhatsApp). No Facebook Shop.',
  },

  NP: {
    countryCode: 'NP',
    countryName: 'Nepal',
    shopEnabled: false,
    instagramShoppingEnabled: false,
    checkoutEnabled: false,
    pixelEnabled: true,
    conversionsApiEnabled: true,
    catalogForAdsEnabled: true,
    messengerEnabled: true,
    whatsappEnabled: true,
    currency: 'NPR',
    recommendedStrategy: 'messaging_first',
    strategyDescription: 'Marketing (Pixel, CAPI, Dynamic Ads) + Messaging (Messenger, WhatsApp). No Facebook Shop.',
  },

  LK: {
    countryCode: 'LK',
    countryName: 'Sri Lanka',
    shopEnabled: false,
    instagramShoppingEnabled: false,
    checkoutEnabled: false,
    pixelEnabled: true,
    conversionsApiEnabled: true,
    catalogForAdsEnabled: true,
    messengerEnabled: true,
    whatsappEnabled: true,
    currency: 'LKR',
    recommendedStrategy: 'messaging_first',
    strategyDescription: 'Marketing (Pixel, CAPI, Dynamic Ads) + Messaging (Messenger, WhatsApp). No Facebook Shop.',
  },

  MM: {
    countryCode: 'MM',
    countryName: 'Myanmar',
    shopEnabled: false,
    instagramShoppingEnabled: false,
    checkoutEnabled: false,
    pixelEnabled: true,
    conversionsApiEnabled: true,
    catalogForAdsEnabled: true,
    messengerEnabled: true,
    whatsappEnabled: true,
    currency: 'MMK',
    recommendedStrategy: 'messaging_first',
    strategyDescription: 'Marketing (Pixel, CAPI, Dynamic Ads) + Messaging (Messenger, WhatsApp). No Facebook Shop.',
  },
};

/**
 * Default configuration for unknown regions
 * Assumes most conservative approach (messaging_first)
 */
const DEFAULT_CONFIG: RegionConfig = {
  countryCode: 'UNKNOWN',
  countryName: 'Unknown Region',
  shopEnabled: false,
  instagramShoppingEnabled: false,
  checkoutEnabled: false,
  pixelEnabled: true,
  conversionsApiEnabled: true,
  catalogForAdsEnabled: true,
  messengerEnabled: true,
  whatsappEnabled: true,
  currency: 'USD',
  recommendedStrategy: 'messaging_first',
  strategyDescription: 'Marketing + Messaging features only. Shop availability unknown.',
};

/**
 * Get region configuration for a country
 * @param countryCode ISO 3166-1 alpha-2 country code (e.g., 'BD', 'US')
 * @returns Region configuration
 */
export function getRegionConfig(countryCode: string): RegionConfig {
  const normalized = countryCode?.toUpperCase().trim();
  
  if (!normalized) {
    return { ...DEFAULT_CONFIG, countryCode: 'BD', countryName: 'Bangladesh' };
  }
  
  const config = REGION_CONFIGS[normalized];
  
  if (config) {
    return config;
  }
  
  // Return default with the provided country code
  return {
    ...DEFAULT_CONFIG,
    countryCode: normalized,
    countryName: `${normalized} (Unknown)`,
  };
}

/**
 * Check if Facebook Commerce (Shop + Checkout) is enabled for a region
 */
export function isCommerceEnabled(countryCode: string): boolean {
  const config = getRegionConfig(countryCode);
  return config.shopEnabled;
}

/**
 * Check if native checkout (on Facebook/Instagram) is available
 */
export function isNativeCheckoutEnabled(countryCode: string): boolean {
  const config = getRegionConfig(countryCode);
  return config.checkoutEnabled;
}

/**
 * Get list of available features for a region
 */
export function getAvailableFeatures(countryCode: string): string[] {
  const config = getRegionConfig(countryCode);
  const features: string[] = [];
  
  if (config.pixelEnabled) features.push('Meta Pixel');
  if (config.conversionsApiEnabled) features.push('Conversions API');
  if (config.catalogForAdsEnabled) features.push('Product Catalogs (for Dynamic Ads)');
  if (config.messengerEnabled) features.push('Messenger API');
  if (config.whatsappEnabled) features.push('WhatsApp Business API');
  if (config.shopEnabled) features.push('Facebook Shop');
  if (config.instagramShoppingEnabled) features.push('Instagram Shopping');
  if (config.checkoutEnabled) features.push('Checkout on Facebook/Instagram');
  
  return features;
}

/**
 * Get list of unavailable features for a region
 */
export function getUnavailableFeatures(countryCode: string): string[] {
  const config = getRegionConfig(countryCode);
  const unavailable: string[] = [];
  
  if (!config.shopEnabled) unavailable.push('Facebook Shop');
  if (!config.instagramShoppingEnabled) unavailable.push('Instagram Shopping');
  if (!config.checkoutEnabled) unavailable.push('Checkout on Facebook/Instagram');
  
  return unavailable;
}

/**
 * Get recommended setup steps based on region
 */
export function getRecommendedSetupSteps(countryCode: string): string[] {
  const config = getRegionConfig(countryCode);
  const steps: string[] = [];
  
  // Marketing setup (always available)
  steps.push('Install Meta Pixel on your storefront');
  steps.push('Set up Conversions API for server-side tracking');
  steps.push('Create Product Catalog for Dynamic Ads');
  
  // Messaging setup
  if (config.messengerEnabled) {
    steps.push('Connect Facebook Page for Messenger');
  }
  if (config.whatsappEnabled) {
    steps.push('Set up WhatsApp Business for order notifications');
  }
  
  // Commerce setup (if available)
  if (config.shopEnabled) {
    steps.push('Enable Facebook Shop in Commerce Manager');
    steps.push('Configure products for Shop');
    
    if (config.checkoutEnabled) {
      steps.push('Enable native checkout');
      steps.push('Set up Order Webhooks');
    } else {
      steps.push('Configure Checkout URL (redirect to your store)');
    }
  } else {
    steps.push('Run Dynamic Retargeting Ads to drive traffic');
    steps.push('Use Collection Ads for product showcases');
  }
  
  return steps;
}

/**
 * Get error/warning message for commerce features based on region
 */
export function getCommerceStatusMessage(countryCode: string): {
  type: 'success' | 'warning' | 'error';
  title: string;
  message: string;
} {
  const config = getRegionConfig(countryCode);
  
  if (config.checkoutEnabled) {
    return {
      type: 'success',
      title: 'Full Commerce Available',
      message: `Facebook Shops with native checkout is available in ${config.countryName}. You can set up a complete Facebook/Instagram commerce experience.`,
    };
  }
  
  if (config.shopEnabled) {
    return {
      type: 'warning',
      title: 'Shop Available (Offsite Checkout)',
      message: `Facebook Shop is available in ${config.countryName}, but checkout must happen on your website. Configure your Checkout URL in Commerce Manager.`,
    };
  }
  
  return {
    type: 'error',
    title: 'Commerce Not Available',
    message: `Facebook Shops and Instagram Shopping are not available in ${config.countryName}. Use Meta Pixel, Conversions API, Dynamic Ads, and Messenger/WhatsApp instead.`,
  };
}

