/**
 * Search API - Global search across products, orders, and customers.
 */

import { NextRequest } from 'next/server';
import { apiHandler, createErrorResponse, createSuccessResponse } from '@/lib/api-middleware';

export const GET = apiHandler(
  { permission: 'search:read' },
  async (request: NextRequest) => {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || '';
    const type = searchParams.get('type') || 'all';

    if (!query || query.length < 2) {
      return createErrorResponse('Search query must be at least 2 characters', 400);
    }

    // Mock search results
    const results: {
      products: Array<{ id: string; name: string; price: number; image: string }>;
      orders: Array<{ id: string; orderNumber: string; total: number; status: string }>;
      customers: Array<{ id: string; name: string; email: string; totalOrders: number }>;
    } = {
      products: [],
      orders: [],
      customers: [],
    };

    if (type === 'all' || type === 'products') {
      results.products = [
        { id: 'prod1', name: 'Wireless Headphones', price: 79.99, image: 'https://via.placeholder.com/150' },
        { id: 'prod2', name: 'Bluetooth Speaker', price: 49.99, image: 'https://via.placeholder.com/150' },
      ].filter(p => p.name.toLowerCase().includes(query.toLowerCase()));
    }

    if (type === 'all' || type === 'orders') {
      results.orders = [
        { id: 'ord1', orderNumber: 'ORD-2024-001', total: 129.99, status: 'delivered' },
      ].filter(o => o.orderNumber.toLowerCase().includes(query.toLowerCase()));
    }

    if (type === 'all' || type === 'customers') {
      results.customers = [
        { id: 'cust1', name: 'John Doe', email: 'john@example.com', totalOrders: 5 },
      ].filter(c => c.name.toLowerCase().includes(query.toLowerCase()) || c.email.toLowerCase().includes(query.toLowerCase()));
    }

    return createSuccessResponse(results);
  }
);

