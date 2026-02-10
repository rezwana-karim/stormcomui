// src/hooks/useOrderStream.ts
// Custom hook for Server-Sent Events order updates
// Provides real-time order notifications with automatic reconnection

'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

// Connection states
export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

// Event types from SSE stream
export interface OrderStreamEvent {
  type: 'new_orders' | 'heartbeat' | 'connected' | 'error';
  data?: {
    newOrdersCount?: number;
    latestOrderCreatedAt?: string | null;
    orders?: Array<{
      id: string;
      orderNumber: string;
      status: string;
      totalAmount: number;
      customerName: string;
      createdAt: string;
    }>;
  };
  message?: string;
  timestamp: string;
}

export interface UseOrderStreamOptions {
  /** Store ID to subscribe to */
  storeId: string;
  /** Whether SSE is enabled (false uses polling fallback) */
  enabled?: boolean;
  /** Callback when new orders are received */
  onNewOrders?: (event: OrderStreamEvent) => void;
  /** Callback on connection status change */
  onStatusChange?: (status: ConnectionStatus) => void;
  /** Callback on any error */
  onError?: (error: Error) => void;
  /** Maximum reconnection attempts before giving up */
  maxReconnectAttempts?: number;
  /** Base delay between reconnection attempts (ms) */
  reconnectDelay?: number;
}

export interface UseOrderStreamReturn {
  /** Current connection status */
  status: ConnectionStatus;
  /** Last received event */
  lastEvent: OrderStreamEvent | null;
  /** Total new orders received since connection */
  newOrdersCount: number;
  /** Manually reconnect */
  reconnect: () => void;
  /** Manually disconnect */
  disconnect: () => void;
  /** Whether SSE is supported in this browser */
  isSupported: boolean;
}

/**
 * Custom hook for real-time order updates via Server-Sent Events
 * 
 * @example
 * ```tsx
 * const { status, lastEvent, newOrdersCount, reconnect } = useOrderStream({
 *   storeId: 'store-123',
 *   enabled: true,
 *   onNewOrders: (event) => {
 *     toast.info(`${event.data?.newOrdersCount} new order(s)!`);
 *     refetchOrders();
 *   },
 * });
 * ```
 */
export function useOrderStream(options: UseOrderStreamOptions): UseOrderStreamReturn {
  const {
    storeId,
    enabled = true,
    onNewOrders,
    onStatusChange,
    onError,
    maxReconnectAttempts = 5,
    reconnectDelay = 1000,
  } = options;

  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const [lastEvent, setLastEvent] = useState<OrderStreamEvent | null>(null);
  const [newOrdersCount, setNewOrdersCount] = useState(0);

  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isMountedRef = useRef(true);
  const connectRef = useRef<() => void>(() => {});

  // Check SSE support
  const isSupported = typeof window !== 'undefined' && 'EventSource' in window;

  // Refs for callbacks to avoid recreating effect
  const onNewOrdersRef = useRef(onNewOrders);
  const onStatusChangeRef = useRef(onStatusChange);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onNewOrdersRef.current = onNewOrders;
    onStatusChangeRef.current = onStatusChange;
    onErrorRef.current = onError;
  }, [onNewOrders, onStatusChange, onError]);

  // Update status and notify
  const updateStatus = useCallback((newStatus: ConnectionStatus) => {
    if (!isMountedRef.current) return;
    setStatus(newStatus);
    onStatusChangeRef.current?.(newStatus);
  }, []);

  // Disconnect function
  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    updateStatus('disconnected');
  }, [updateStatus]);

  // Connect function
  const connect = useCallback(() => {
    if (!isSupported || !enabled || !storeId) {
      return;
    }

    // Close existing connection
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    updateStatus('connecting');

    try {
      const url = `/api/orders/stream?storeId=${encodeURIComponent(storeId)}`;
      const eventSource = new EventSource(url);
      eventSourceRef.current = eventSource;

      eventSource.onopen = () => {
        if (!isMountedRef.current) return;
        reconnectAttemptsRef.current = 0; // Reset on successful connection
        // Status will be set to 'connected' when we receive the connected event
      };

      eventSource.onmessage = (event) => {
        if (!isMountedRef.current) return;

        try {
          const data: OrderStreamEvent = JSON.parse(event.data);
          setLastEvent(data);

          switch (data.type) {
            case 'connected':
              updateStatus('connected');
              break;

            case 'new_orders':
              if (data.data?.newOrdersCount) {
                setNewOrdersCount((prev) => prev + data.data!.newOrdersCount!);
                onNewOrdersRef.current?.(data);
              }
              break;

            case 'heartbeat':
              // Keep connection alive, no action needed
              break;

            case 'error':
              if (data.message?.includes('reconnect')) {
                // Server requested reconnection
                disconnect();
                reconnectAttemptsRef.current = 0;
                reconnectTimeoutRef.current = setTimeout(() => connectRef.current(), reconnectDelay);
              }
              break;
          }
        } catch (parseError) {
          console.error('Failed to parse SSE event:', parseError);
        }
      };

      eventSource.onerror = () => {
        if (!isMountedRef.current) return;

        // EventSource will automatically try to reconnect
        // But we track attempts and give up after maxReconnectAttempts
        reconnectAttemptsRef.current++;

        if (reconnectAttemptsRef.current >= maxReconnectAttempts) {
          updateStatus('error');
          onErrorRef.current?.(new Error('Max reconnection attempts exceeded'));
          disconnect();
        } else {
          updateStatus('connecting');
          // EventSource handles reconnection, but we can add exponential backoff
          const delay = reconnectDelay * Math.pow(2, reconnectAttemptsRef.current - 1);
          
          disconnect();
          reconnectTimeoutRef.current = setTimeout(() => {
            if (isMountedRef.current && enabled) {
              connectRef.current();
            }
          }, Math.min(delay, 30000)); // Cap at 30 seconds
        }
      };
    } catch (error) {
      updateStatus('error');
      onErrorRef.current?.(error instanceof Error ? error : new Error('Failed to connect'));
    }
  }, [storeId, enabled, isSupported, maxReconnectAttempts, reconnectDelay, updateStatus, disconnect]);

  // Keep connectRef updated
  useEffect(() => {
    connectRef.current = connect;
  }, [connect]);

  // Reconnect function (manual)
  const reconnect = useCallback(() => {
    reconnectAttemptsRef.current = 0;
    disconnect();
    connect();
  }, [connect, disconnect]);

  // Setup and cleanup effect
  useEffect(() => {
    isMountedRef.current = true;
    
    // Use a timeout to defer the connect call, avoiding sync setState in effect
    let connectTimeout: NodeJS.Timeout | null = null;
    
    if (enabled && storeId && isSupported) {
      connectTimeout = setTimeout(() => {
        if (isMountedRef.current) {
          connect();
        }
      }, 0);
    }

    return () => {
      isMountedRef.current = false;
      if (connectTimeout) {
        clearTimeout(connectTimeout);
      }
      disconnect();
    };
  }, [enabled, storeId, isSupported, connect, disconnect]);

  // Reset new orders count when storeId changes
  // Use a ref to track the previous storeId to avoid sync setState
  const prevStoreIdRef = useRef(storeId);
  useEffect(() => {
    if (prevStoreIdRef.current !== storeId) {
      prevStoreIdRef.current = storeId;
      // Defer the state update
      setTimeout(() => {
        if (isMountedRef.current) {
          setNewOrdersCount(0);
        }
      }, 0);
    }
  }, [storeId]);

  return {
    status,
    lastEvent,
    newOrdersCount,
    reconnect,
    disconnect,
    isSupported,
  };
}

export default useOrderStream;

