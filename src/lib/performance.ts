/**
 * Performance Monitoring Utilities for StormCom
 * 
 * Provides Web Vitals tracking, custom metrics, and error reporting
 * integrated with Vercel Analytics.
 */

import { track } from "@vercel/analytics";

// Web Vitals types
export interface WebVital {
  id: string;
  name: string;
  value: number;
  rating: "good" | "needs-improvement" | "poor";
  delta: number;
  entries: PerformanceEntry[];
}

export interface PerformanceMetric {
  name: string;
  value: number;
  unit?: string;
  tags?: Record<string, string>;
}

// Performance thresholds (based on Core Web Vitals)
const THRESHOLDS = {
  LCP: { good: 2500, poor: 4000 }, // Largest Contentful Paint
  FID: { good: 100, poor: 300 }, // First Input Delay
  CLS: { good: 0.1, poor: 0.25 }, // Cumulative Layout Shift
  FCP: { good: 1800, poor: 3000 }, // First Contentful Paint
  TTFB: { good: 800, poor: 1800 }, // Time to First Byte
  INP: { good: 200, poor: 500 }, // Interaction to Next Paint
};

/**
 * Get rating for a metric value
 */
function getRating(
  name: string,
  value: number
): "good" | "needs-improvement" | "poor" {
  const threshold = THRESHOLDS[name as keyof typeof THRESHOLDS];
  if (!threshold) return "needs-improvement";
  if (value <= threshold.good) return "good";
  if (value >= threshold.poor) return "poor";
  return "needs-improvement";
}

/**
 * Track a Web Vital metric
 */
export function trackWebVital(vital: WebVital): void {
  // Send to Vercel Analytics
  track("web-vital", {
    name: vital.name,
    value: Math.round(vital.value),
    rating: vital.rating,
    delta: Math.round(vital.delta),
  });

  // Log to console in development
  if (process.env.NODE_ENV === "development") {
    console.log(
      `[Web Vital] ${vital.name}: ${vital.value.toFixed(2)} (${vital.rating})`
    );
  }
}

/**
 * Track a custom performance metric
 */
export function trackPerformance(metric: PerformanceMetric): void {
  track("performance", {
    name: metric.name,
    value: metric.value,
    unit: metric.unit || "ms",
    ...metric.tags,
  });

  if (process.env.NODE_ENV === "development") {
    console.log(
      `[Performance] ${metric.name}: ${metric.value}${metric.unit || "ms"}`
    );
  }
}

/**
 * Measure async function performance
 */
export async function measureAsync<T>(
  name: string,
  fn: () => Promise<T>,
  tags?: Record<string, string>
): Promise<T> {
  const start = performance.now();
  try {
    const result = await fn();
    const duration = performance.now() - start;
    trackPerformance({ name, value: duration, tags });
    return result;
  } catch (error) {
    const duration = performance.now() - start;
    trackPerformance({
      name: `${name}_error`,
      value: duration,
      tags: { ...tags, error: "true" },
    });
    throw error;
  }
}

/**
 * Measure sync function performance
 */
export function measureSync<T>(
  name: string,
  fn: () => T,
  tags?: Record<string, string>
): T {
  const start = performance.now();
  try {
    const result = fn();
    const duration = performance.now() - start;
    trackPerformance({ name, value: duration, tags });
    return result;
  } catch (error) {
    const duration = performance.now() - start;
    trackPerformance({
      name: `${name}_error`,
      value: duration,
      tags: { ...tags, error: "true" },
    });
    throw error;
  }
}

// E-commerce specific tracking
export const ecommerceEvents = {
  /**
   * Track product view
   */
  viewProduct: (productId: string, productName: string, price: number) => {
    track("product_view", {
      product_id: productId,
      product_name: productName,
      price: price.toString(),
    });
  },

  /**
   * Track add to cart
   */
  addToCart: (
    productId: string,
    productName: string,
    quantity: number,
    price: number
  ) => {
    track("add_to_cart", {
      product_id: productId,
      product_name: productName,
      quantity: quantity.toString(),
      price: price.toString(),
      total: (quantity * price).toString(),
    });
  },

  /**
   * Track remove from cart
   */
  removeFromCart: (productId: string, productName: string, quantity: number) => {
    track("remove_from_cart", {
      product_id: productId,
      product_name: productName,
      quantity: quantity.toString(),
    });
  },

  /**
   * Track checkout start
   */
  beginCheckout: (cartTotal: number, itemCount: number) => {
    track("begin_checkout", {
      cart_total: cartTotal.toString(),
      item_count: itemCount.toString(),
    });
  },

  /**
   * Track purchase complete
   */
  purchase: (
    orderId: string,
    total: number,
    itemCount: number,
    paymentMethod?: string
  ) => {
    track("purchase", {
      order_id: orderId,
      total: total.toString(),
      item_count: itemCount.toString(),
      payment_method: paymentMethod || "unknown",
    });
  },

  /**
   * Track search
   */
  search: (query: string, resultsCount: number) => {
    track("search", {
      query,
      results_count: resultsCount.toString(),
    });
  },

  /**
   * Track category view
   */
  viewCategory: (categoryId: string, categoryName: string) => {
    track("category_view", {
      category_id: categoryId,
      category_name: categoryName,
    });
  },

  /**
   * Track coupon applied
   */
  applyCoupon: (couponCode: string, discount: number, success: boolean) => {
    track("coupon_applied", {
      coupon_code: couponCode,
      discount: discount.toString(),
      success: success.toString(),
    });
  },
};

// User interaction tracking
export const interactionEvents = {
  /**
   * Track feature usage
   */
  useFeature: (featureName: string, context?: string) => {
    track("feature_use", {
      feature: featureName,
      context: context || "unknown",
    });
  },

  /**
   * Track button click
   */
  clickButton: (buttonName: string, location: string) => {
    track("button_click", {
      button: buttonName,
      location,
    });
  },

  /**
   * Track navigation
   */
  navigate: (from: string, to: string) => {
    track("navigation", {
      from,
      to,
    });
  },

  /**
   * Track modal open
   */
  openModal: (modalName: string) => {
    track("modal_open", {
      modal: modalName,
    });
  },

  /**
   * Track filter change
   */
  filterChange: (filterName: string, value: string) => {
    track("filter_change", {
      filter: filterName,
      value,
    });
  },

  /**
   * Track sort change
   */
  sortChange: (sortField: string, direction: "asc" | "desc") => {
    track("sort_change", {
      field: sortField,
      direction,
    });
  },
};

// Error tracking
export const errorEvents = {
  /**
   * Track client error
   */
  clientError: (
    errorName: string,
    errorMessage: string,
    componentStack?: string
  ) => {
    track("client_error", {
      name: errorName,
      message: errorMessage.substring(0, 500), // Limit message length
      component: componentStack?.substring(0, 200) || "unknown",
    });
  },

  /**
   * Track API error
   */
  apiError: (
    endpoint: string,
    statusCode: number,
    errorMessage: string
  ) => {
    track("api_error", {
      endpoint,
      status_code: statusCode.toString(),
      message: errorMessage.substring(0, 500),
    });
  },

  /**
   * Track validation error
   */
  validationError: (formName: string, fieldName: string, errorType: string) => {
    track("validation_error", {
      form: formName,
      field: fieldName,
      error_type: errorType,
    });
  },
};

/**
 * Create a performance mark for later measurement
 */
export function mark(name: string): void {
  if (typeof performance !== "undefined") {
    performance.mark(name);
  }
}

/**
 * Measure between two marks
 */
export function measureMark(
  name: string,
  startMark: string,
  endMark?: string
): number | null {
  if (typeof performance === "undefined") return null;

  try {
    if (endMark) {
      performance.measure(name, startMark, endMark);
    } else {
      performance.measure(name, startMark);
    }

    const entries = performance.getEntriesByName(name, "measure");
    const entry = entries[entries.length - 1];
    
    if (entry) {
      trackPerformance({ name, value: entry.duration });
      return entry.duration;
    }
  } catch {
    // Ignore measurement errors
  }

  return null;
}

/**
 * Get current memory usage (if available)
 */
export function getMemoryUsage(): {
  usedJSHeapSize: number;
  totalJSHeapSize: number;
  jsHeapSizeLimit: number;
} | null {
  if (
    typeof performance !== "undefined" &&
    "memory" in performance &&
    performance.memory
  ) {
    const memory = performance.memory as {
      usedJSHeapSize: number;
      totalJSHeapSize: number;
      jsHeapSizeLimit: number;
    };
    return {
      usedJSHeapSize: memory.usedJSHeapSize,
      totalJSHeapSize: memory.totalJSHeapSize,
      jsHeapSizeLimit: memory.jsHeapSizeLimit,
    };
  }
  return null;
}

/**
 * Report memory usage
 */
export function reportMemoryUsage(): void {
  const memory = getMemoryUsage();
  if (memory) {
    trackPerformance({
      name: "js_heap_used",
      value: Math.round(memory.usedJSHeapSize / 1024 / 1024),
      unit: "MB",
    });
  }
}

// Export getRating for external use
export { getRating };

