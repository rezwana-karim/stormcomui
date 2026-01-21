/**
 * Test Utilities
 * 
 * Custom render functions and utilities for testing React components
 * with all necessary providers.
 */

import { ReactNode } from 'react';
import { render, RenderOptions } from '@testing-library/react';
import { SessionProvider } from 'next-auth/react';
import { ThemeProvider } from 'next-themes';

/**
 * Default session for SessionProvider
 */
const defaultSession = {
  user: {
    id: 'user_test123',
    email: 'test@example.com',
    name: 'Test User',
    isSuperAdmin: false,
    permissions: [],
  },
  expires: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
};

/**
 * All providers wrapper for testing
 */
function AllTheProviders({ children }: { children: ReactNode }) {
  return (
    <SessionProvider session={defaultSession}>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        {children}
      </ThemeProvider>
    </SessionProvider>
  );
}

/**
 * Custom render with all providers
 */
function customRender(
  ui: React.ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) {
  return render(ui, { wrapper: AllTheProviders, ...options });
}

/**
 * Create a mock Next.js Request object
 */
export function createMockRequest(
  url: string,
  options: RequestInit = {}
): Request {
  const fullUrl = url.startsWith('http') ? url : `http://localhost:3000${url}`;
  return new Request(fullUrl, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
}

/**
 * Create a mock NextRequest with common configurations
 */
export function createNextRequest(
  url: string,
  options: {
    method?: string;
    body?: Record<string, unknown>;
    headers?: Record<string, string>;
    searchParams?: Record<string, string>;
  } = {}
): Request {
  const { method = 'GET', body, headers = {}, searchParams = {} } = options;
  
  // Build URL with search params
  const urlWithParams = new URL(url, 'http://localhost:3000');
  Object.entries(searchParams).forEach(([key, value]) => {
    urlWithParams.searchParams.set(key, value);
  });
  
  const requestInit: RequestInit = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  };
  
  if (body && method !== 'GET') {
    requestInit.body = JSON.stringify(body);
  }
  
  return new Request(urlWithParams.toString(), requestInit);
}

/**
 * Parse JSON response safely
 */
export async function parseJsonResponse<T = unknown>(response: Response): Promise<T> {
  const text = await response.text();
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(`Failed to parse JSON response: ${text}`);
  }
}

/**
 * Assert response status and return body
 */
export async function expectResponse<T = unknown>(
  response: Response,
  expectedStatus: number
): Promise<T> {
  expect(response.status).toBe(expectedStatus);
  return parseJsonResponse<T>(response);
}

/**
 * Wait for a specific amount of time (for testing async operations)
 */
export function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Create a mock store access context
 */
export function createStoreContext(storeId: string = 'store_test123') {
  return {
    storeId,
    organizationId: 'org_test123',
    userId: 'user_test123',
    role: 'OWNER' as const,
    permissions: ['products:read', 'products:write', 'orders:read', 'orders:write'],
  };
}

// Re-export everything from testing-library
export * from '@testing-library/react';
export { customRender as render };
