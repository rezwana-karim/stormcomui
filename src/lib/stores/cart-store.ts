/**
 * Cart Store - Global cart state management with Zustand
 * Supports multi-store isolation and localStorage persistence
 *
 * IMPORTANT: We use a single global store but track storeSlug to handle multi-store isolation.
 * When switching stores, the cart automatically loads the correct store's data.
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { DiscountType } from '@/lib/discount-utils';

export interface CartItem {
  key: string;
  productId: string;
  productName: string;
  productSlug: string;
  variantId?: string;
  variantSku?: string;
  price: number;  // Final price (after discount)
  originalPrice: number;  // Original price before discount
  quantity: number;
  thumbnailUrl?: string | null;
  // Courier prices for delivery calculation
  courierPriceInsideDhaka?: number | null;
  courierPriceOutsideDhaka?: number | null;
  // Discount info (for display purposes)
  discountType?: DiscountType | null;
  discountValue?: number | null;
  discountAmount?: number;  // Amount saved per unit
}

// Delivery location type for courier pricing
export type DeliveryLocation = 'inside_dhaka' | 'outside_dhaka';

interface CartState {
  items: CartItem[];
  storeSlug: string | null;
  deliveryLocation: DeliveryLocation | null;
}

interface CartActions {
  setStoreSlug: (slug: string) => void;
  addItem: (item: Omit<CartItem, 'key'>) => void;
  removeItem: (key: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  clearCart: () => void;
  setDeliveryLocation: (location: DeliveryLocation) => void;
  getItemCount: () => number;
  getSubtotal: () => number;
  getOriginalSubtotal: () => number;  // Total before discounts
  getTotalDiscount: () => number;     // Total savings from discounts
  getCourierTotal: () => number;
  getEstimatedShipping: (freeShippingThreshold?: number, shippingCost?: number) => number;
  getTotal: (freeShippingThreshold?: number, shippingCost?: number) => number;
}

type CartStore = CartState & CartActions;

// Cache for per-store carts (stored in localStorage with different keys)
const getStorageKey = (slug: string) => `cart_${slug}`;

/**
 * Safely parse saved cart data from localStorage
 * @param cartJson - JSON string from localStorage
 * @returns Array of cart items or empty array on error
 */
function parseSavedCart(cartJson: string): CartItem[] {
  try {
    const parsed = JSON.parse(cartJson);
    return Array.isArray(parsed.items) ? parsed.items : [];
  } catch (e) {
    console.error('[Cart] Failed to parse saved cart:', e);
    return [];
  }
}

/**
 * Generate unique cart item key
 * @param productId - Product ID
 * @param variantId - Optional variant ID
 * @returns Unique cart item key
 */
export function generateCartItemKey(productId: string, variantId?: string): string {
  return variantId ? `variant_${variantId}` : `product_${productId}`;
}

/**
 * Global cart store with per-store isolation
 * Automatically syncs with localStorage based on current storeSlug
 */
export const useCart = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      storeSlug: null,
      deliveryLocation: null,

      setStoreSlug: (slug) => {
        const { storeSlug: currentSlug, items: currentItems } = get();
        
        // Ensure we're in browser environment for localStorage access
        if (typeof window === 'undefined') {
          set({ items: [], storeSlug: slug });
          return;
        }

        // Save current cart before switching stores (if we have items to save)
        if (currentSlug && currentSlug !== slug && currentItems.length > 0) {
          localStorage.setItem(getStorageKey(currentSlug), JSON.stringify({ items: currentItems }));
        }

        // Always load cart for the store from localStorage (handles hydration and refresh)
        const savedCart = localStorage.getItem(getStorageKey(slug));
        const items = savedCart ? parseSavedCart(savedCart) : [];
        
        // Update state if:
        // 1. Slug has changed (switching stores)
        // 2. Current items length doesn't match saved items length (hydration/refresh case)
        // 3. Current items is empty but saved items exist (handles initial hydration)
        if (currentSlug !== slug || currentItems.length !== items.length || (currentItems.length === 0 && items.length > 0)) {
          set({ items, storeSlug: slug });
        }
      },

      addItem: (item) => {
        set((state) => {
          // Generate unique key for cart item using utility function
          const key = generateCartItemKey(item.productId, item.variantId);

          const existingItemIndex = state.items.findIndex((i) => i.key === key);

          if (existingItemIndex >= 0) {
            // Update existing item quantity
            const updatedItems = [...state.items];
            updatedItems[existingItemIndex] = {
              ...updatedItems[existingItemIndex],
              quantity: updatedItems[existingItemIndex].quantity + item.quantity,
            };
            return { items: updatedItems };
          }

          // Add new item
          return {
            items: [...state.items, { ...item, key }],
          };
        });

        // Save to localStorage and dispatch event
        const state = get();
        if (state.storeSlug && typeof window !== 'undefined') {
          localStorage.setItem(
            getStorageKey(state.storeSlug),
            JSON.stringify({ items: state.items })
          );
          window.dispatchEvent(new CustomEvent('cartUpdated'));
        }
      },

      removeItem: (key) => {
        set((state) => ({
          items: state.items.filter((item) => item.key !== key),
        }));

        // Save and dispatch
        const state = get();
        if (state.storeSlug && typeof window !== 'undefined') {
          localStorage.setItem(
            getStorageKey(state.storeSlug),
            JSON.stringify({ items: state.items })
          );
          window.dispatchEvent(new CustomEvent('cartUpdated'));
        }
      },

      updateQuantity: (key, quantity) => {
        if (quantity <= 0) {
          get().removeItem(key);
          return;
        }

        set((state) => ({
          items: state.items.map((item) =>
            item.key === key ? { ...item, quantity } : item
          ),
        }));

        // Save and dispatch
        const state = get();
        if (state.storeSlug && typeof window !== 'undefined') {
          localStorage.setItem(
            getStorageKey(state.storeSlug),
            JSON.stringify({ items: state.items })
          );
          window.dispatchEvent(new CustomEvent('cartUpdated'));
        }
      },

      clearCart: () => {
        set({ items: [], deliveryLocation: null });

        // Save and dispatch
        const state = get();
        if (state.storeSlug && typeof window !== 'undefined') {
          localStorage.setItem(
            getStorageKey(state.storeSlug),
            JSON.stringify({ items: [] })
          );
          window.dispatchEvent(new CustomEvent('cartUpdated'));
        }
      },

      setDeliveryLocation: (location) => {
        set({ deliveryLocation: location });
        
        // Dispatch event for components to react
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('cartUpdated'));
        }
      },

      getItemCount: () => {
        return get().items.reduce((sum, item) => sum + item.quantity, 0);
      },

      getSubtotal: () => {
        return get().items.reduce(
          (sum, item) => sum + item.price * item.quantity,
          0
        );
      },

      getOriginalSubtotal: () => {
        return get().items.reduce(
          (sum, item) => sum + (item.originalPrice || item.price) * item.quantity,
          0
        );
      },

      getTotalDiscount: () => {
        return get().items.reduce(
          (sum, item) => sum + (item.discountAmount || 0) * item.quantity,
          0
        );
      },

      getCourierTotal: () => {
        const { items, deliveryLocation } = get();
        if (!deliveryLocation || items.length === 0) return 0;
        
        // Single delivery charge per order - take the maximum courier price among all items
        const maxCourierPrice = Math.max(
          ...items.map((item) => {
            return deliveryLocation === 'inside_dhaka'
              ? (item.courierPriceInsideDhaka ?? 0)
              : (item.courierPriceOutsideDhaka ?? 0);
          })
        );
        
        return maxCourierPrice;
      },

      getEstimatedShipping: () => {
        // Shipping is now handled by courier pricing
        return 0;
      },

      getTotal: () => {
        // Total = Subtotal + Courier (no separate shipping)
        const subtotal = get().getSubtotal();
        const courierTotal = get().getCourierTotal();
        return subtotal + courierTotal;
      },
    }),
    {
      name: 'cart-global-state', // Just for zustand state tracking
      storage: createJSONStorage(() => {
        if (typeof window !== 'undefined') {
          return localStorage;
        }
        // Return a no-op storage for SSR
        return {
          getItem: () => null,
          setItem: () => {},
          removeItem: () => {},
        };
      }),
      partialize: (state) => ({ storeSlug: state.storeSlug }), // Only persist storeSlug, NOT deliveryLocation
    }
  )
);

