"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  trackPerformance,
  ecommerceEvents,
  interactionEvents,
  errorEvents,
  measureAsync,
  mark,
  measureMark,
} from "@/lib/performance";

/**
 * Hook to track page view performance
 * Measures time from navigation start to component mount
 */
export function usePagePerformance(pageName?: string) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const mountTimeRef = React.useRef<number>(0);

  React.useEffect(() => {
    mountTimeRef.current = performance.now();
    const name = pageName || pathname;

    // Track page load time
    if (typeof window !== "undefined" && window.performance) {
      const navigation = performance.getEntriesByType(
        "navigation"
      )[0] as PerformanceNavigationTiming | undefined;

      if (navigation) {
        trackPerformance({
          name: "page_load",
          value: navigation.loadEventEnd - navigation.startTime,
          tags: { page: name },
        });

        trackPerformance({
          name: "dom_content_loaded",
          value: navigation.domContentLoadedEventEnd - navigation.startTime,
          tags: { page: name },
        });

        trackPerformance({
          name: "time_to_interactive",
          value: navigation.domInteractive - navigation.startTime,
          tags: { page: name },
        });
      }
    }

    // Mark page mount
    mark(`page_mount_${name}`);

    return () => {
      // Track time spent on page
      const timeSpent = performance.now() - mountTimeRef.current;
      trackPerformance({
        name: "time_on_page",
        value: timeSpent,
        tags: { page: name },
      });
    };
  }, [pathname, pageName]);

  // Track search param changes
  React.useEffect(() => {
    const params = searchParams.toString();
    if (params) {
      interactionEvents.navigate(pathname, `${pathname}?${params}`);
    }
  }, [searchParams, pathname]);

  return {
    markEvent: (eventName: string) => mark(`${pageName || pathname}_${eventName}`),
    measureEvent: (eventName: string, startMark: string) =>
      measureMark(eventName, startMark),
  };
}

/**
 * Hook to track component render performance
 */
export function useRenderPerformance(componentName: string) {
  const renderCountRef = React.useRef(0);

  // Keep componentName in a ref to avoid adding it to the effect deps
  const componentRef = React.useRef(componentName);

  // Track the end timestamp of the last render; useLayoutEffect runs after render commit
  const lastRenderEndRef = React.useRef<number | null>(null);

  React.useLayoutEffect(() => {
    const now = typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now();

    const start = lastRenderEndRef.current ?? now;

    renderCountRef.current += 1;

    const renderTime = now - start;

    try {
      trackPerformance({
        name: 'component_render',
        value: renderTime,
        tags: {
          component: componentRef.current,
          render_count: renderCountRef.current.toString(),
        },
      });
    } catch (e) {
      // Swallow tracking errors to avoid breaking the app
      console.warn('Failed to track component render performance', e);
    }

    lastRenderEndRef.current = now;
  });

  // Expose a getter to avoid reading ref.current during render
  return {
    getRenderCount: () => renderCountRef.current,
  };
}

/**
 * Hook to track async data fetching performance
 */
export function useAsyncPerformance<T>(
  fetchFn: () => Promise<T>,
  options?: {
    name?: string;
    enabled?: boolean;
    onSuccess?: (data: T) => void;
    onError?: (error: Error) => void;
  }
) {
  const [data, setData] = React.useState<T | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<Error | null>(null);

  const { name = "async_fetch", enabled = true, onSuccess, onError } = options ?? {};

  const execute = React.useCallback(async () => {
    if (!enabled) return;

    setIsLoading(true);
    setError(null);

    try {
      const result = await measureAsync(name, fetchFn);
      setData(result);
      onSuccess?.(result);
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setError(error);
      onError?.(error);
      errorEvents.clientError(name, error.message);
    } finally {
      setIsLoading(false);
    }
  }, [enabled, name, fetchFn, onSuccess, onError]);

  return { data, isLoading, error, execute, refetch: execute };
}

/**
 * Hook to track e-commerce events
 */
export function useEcommerceTracking() {
  const viewProduct = React.useCallback(
    (productId: string, productName: string, price: number) => {
      ecommerceEvents.viewProduct(productId, productName, price);
    },
    []
  );

  const addToCart = React.useCallback(
    (
      productId: string,
      productName: string,
      quantity: number,
      price: number
    ) => {
      ecommerceEvents.addToCart(productId, productName, quantity, price);
    },
    []
  );

  const removeFromCart = React.useCallback(
    (productId: string, productName: string, quantity: number) => {
      ecommerceEvents.removeFromCart(productId, productName, quantity);
    },
    []
  );

  const beginCheckout = React.useCallback(
    (cartTotal: number, itemCount: number) => {
      ecommerceEvents.beginCheckout(cartTotal, itemCount);
    },
    []
  );

  const completePurchase = React.useCallback(
    (
      orderId: string,
      total: number,
      itemCount: number,
      paymentMethod?: string
    ) => {
      ecommerceEvents.purchase(orderId, total, itemCount, paymentMethod);
    },
    []
  );

  const trackSearch = React.useCallback((query: string, resultsCount: number) => {
    ecommerceEvents.search(query, resultsCount);
  }, []);

  const applyCoupon = React.useCallback(
    (couponCode: string, discount: number, success: boolean) => {
      ecommerceEvents.applyCoupon(couponCode, discount, success);
    },
    []
  );

  return {
    viewProduct,
    addToCart,
    removeFromCart,
    beginCheckout,
    completePurchase,
    trackSearch,
    applyCoupon,
  };
}

/**
 * Hook to track interaction events
 */
export function useInteractionTracking() {
  const trackFeature = React.useCallback((featureName: string, context?: string) => {
    interactionEvents.useFeature(featureName, context);
  }, []);

  const trackClick = React.useCallback((buttonName: string, location: string) => {
    interactionEvents.clickButton(buttonName, location);
  }, []);

  const trackModal = React.useCallback((modalName: string) => {
    interactionEvents.openModal(modalName);
  }, []);

  const trackFilter = React.useCallback((filterName: string, value: string) => {
    interactionEvents.filterChange(filterName, value);
  }, []);

  const trackSort = React.useCallback(
    (sortField: string, direction: "asc" | "desc") => {
      interactionEvents.sortChange(sortField, direction);
    },
    []
  );

  return {
    trackFeature,
    trackClick,
    trackModal,
    trackFilter,
    trackSort,
  };
}

/**
 * Hook to track errors
 */
export function useErrorTracking() {
  const trackClientError = React.useCallback(
    (error: Error, componentStack?: string) => {
      errorEvents.clientError(error.name, error.message, componentStack);
    },
    []
  );

  const trackApiError = React.useCallback(
    (endpoint: string, statusCode: number, message: string) => {
      errorEvents.apiError(endpoint, statusCode, message);
    },
    []
  );

  const trackValidationError = React.useCallback(
    (formName: string, fieldName: string, errorType: string) => {
      errorEvents.validationError(formName, fieldName, errorType);
    },
    []
  );

  return {
    trackClientError,
    trackApiError,
    trackValidationError,
  };
}

/**
 * Context for performance tracking
 */
interface PerformanceContextValue {
  isEnabled: boolean;
  trackEvent: (name: string, data?: Record<string, string>) => void;
}

const PerformanceContext = React.createContext<PerformanceContextValue>({
  isEnabled: true,
  trackEvent: () => {},
});

export function PerformanceProvider({
  children,
  enabled = true,
}: {
  children: React.ReactNode;
  enabled?: boolean;
}) {
  const trackEvent = React.useCallback(
    (name: string, data?: Record<string, string>) => {
      if (!enabled) return;
      trackPerformance({ name, value: 1, tags: data });
    },
    [enabled]
  );

  return (
    <PerformanceContext.Provider value={{ isEnabled: enabled, trackEvent }}>
      {children}
    </PerformanceContext.Provider>
  );
}

export function usePerformanceContext() {
  return React.useContext(PerformanceContext);
}
