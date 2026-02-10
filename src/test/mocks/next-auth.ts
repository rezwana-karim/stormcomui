/**
 * NextAuth Mock Utility
 * 
 * Provides mock session and authentication utilities for testing.
 */

import { vi } from 'vitest';
import type { Session } from 'next-auth';

/**
 * Default mock session for authenticated tests
 */
export const mockSession: Session = {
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
 * Mock session with store access
 */
export const mockStoreOwnerSession: Session = {
  user: {
    id: 'owner_test123',
    email: 'owner@example.com',
    name: 'Store Owner',
    isSuperAdmin: false,
    storeRole: 'OWNER',
    storeId: 'store_test123',
    permissions: ['products:read', 'products:write', 'orders:read', 'orders:write'],
  },
  expires: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
};

/**
 * Mock session with admin privileges
 */
export const mockAdminSession: Session = {
  user: {
    id: 'admin_test123',
    email: 'admin@stormcom.dev',
    name: 'Super Admin',
    isSuperAdmin: true,
    organizationRole: 'SUPER_ADMIN',
    organizationId: 'org_test123',
    permissions: ['*'],
  },
  expires: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
};

/**
 * Mock getServerSession function
 */
export const mockGetServerSession = vi.fn<() => Promise<Session | null>>();

/**
 * Setup NextAuth mocks
 */
vi.mock('next-auth', () => ({
  default: vi.fn(),
  getServerSession: () => mockGetServerSession(),
}));

vi.mock('@/lib/auth', () => ({
  authOptions: {
    providers: [],
    callbacks: {},
  },
}));

/**
 * Helper: Set authenticated session
 */
export function mockAuthenticatedSession(session: Partial<Session> = {}) {
  const mergedSession: Session = {
    ...mockSession,
    ...session,
    user: {
      ...mockSession.user,
      ...(session.user || {}),
    },
  };
  mockGetServerSession.mockResolvedValue(mergedSession);
}

/**
 * Helper: Set store owner session
 */
export function mockStoreOwnerAuthentication(storeId: string = 'store_test123') {
  const session: Session = {
    ...mockStoreOwnerSession,
    user: {
      ...mockStoreOwnerSession.user,
      storeId,
    },
  };
  mockGetServerSession.mockResolvedValue(session);
}

/**
 * Helper: Set admin session
 */
export function mockAdminAuthentication() {
  mockGetServerSession.mockResolvedValue(mockAdminSession);
}

/**
 * Helper: Set unauthenticated state
 */
export function mockUnauthenticatedSession() {
  mockGetServerSession.mockResolvedValue(null);
}

/**
 * Helper: Reset all auth mocks
 */
export function resetAuthMocks() {
  mockGetServerSession.mockReset();
}

