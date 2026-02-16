/**
 * CSRF Protection Module
 * 
 * Provides Cross-Site Request Forgery protection for Server Actions
 * and API routes in the StormCom e-commerce platform.
 * 
 * Uses double-submit cookie pattern with cryptographically secure tokens.
 * 
 * @module security/csrf
 */

import { randomBytes, timingSafeEqual } from 'crypto';
import { cookies, headers } from 'next/headers';

// Constants
const CSRF_TOKEN_LENGTH = 32;
const CSRF_COOKIE_NAME = '__Host-csrf-token'; // __Host- prefix for additional security
const CSRF_HEADER_NAME = 'x-csrf-token';
const CSRF_FORM_FIELD = '_csrf';
const TOKEN_EXPIRY_MS = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Generate a cryptographically secure CSRF token
 */
export function generateCSRFToken(): string {
  return randomBytes(CSRF_TOKEN_LENGTH).toString('hex');
}

/**
 * Get or create a CSRF token for the current session
 * 
 * The token is stored in an HttpOnly, Secure, SameSite=Strict cookie.
 * Returns the token value to be included in forms/headers.
 * 
 * @example
 * // In a Server Component:
 * const csrfToken = await getOrCreateCSRFToken();
 * // Pass to client for form submission
 */
export async function getOrCreateCSRFToken(): Promise<string> {
  const cookieStore = await cookies();
  const existingToken = cookieStore.get(CSRF_COOKIE_NAME)?.value;
  
  if (existingToken) {
    return existingToken;
  }
  
  const token = generateCSRFToken();
  
  cookieStore.set(CSRF_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: TOKEN_EXPIRY_MS / 1000, // in seconds
    path: '/',
  });
  
  return token;
}

/**
 * Validate a CSRF token against the stored cookie
 * 
 * Uses timing-safe comparison to prevent timing attacks.
 * 
 * @param submittedToken - Token from header or form body
 * @returns true if valid, false otherwise
 */
export async function validateCSRFToken(submittedToken: string | null | undefined): Promise<boolean> {
  if (!submittedToken) {
    return false;
  }
  
  const cookieStore = await cookies();
  const storedToken = cookieStore.get(CSRF_COOKIE_NAME)?.value;
  
  if (!storedToken) {
    return false;
  }
  
  // Tokens must be same length for timing-safe comparison
  if (submittedToken.length !== storedToken.length) {
    return false;
  }
  
  try {
    const submittedBuffer = Buffer.from(submittedToken, 'utf8');
    const storedBuffer = Buffer.from(storedToken, 'utf8');
    
    return timingSafeEqual(submittedBuffer, storedBuffer);
  } catch {
    return false;
  }
}

/**
 * Extract CSRF token from request
 * 
 * Checks header first, then form body field
 */
export async function extractCSRFToken(request?: Request): Promise<string | null> {
  // Try header first
  const headersList = await headers();
  const headerToken = headersList.get(CSRF_HEADER_NAME);
  
  if (headerToken) {
    return headerToken;
  }
  
  // Try request body for form submissions
  if (request && request.method !== 'GET') {
    try {
      const contentType = request.headers.get('content-type');
      
      if (contentType?.includes('application/x-www-form-urlencoded') || 
          contentType?.includes('multipart/form-data')) {
        const formData = await request.clone().formData();
        const formToken = formData.get(CSRF_FORM_FIELD);
        if (typeof formToken === 'string') {
          return formToken;
        }
      } else if (contentType?.includes('application/json')) {
        const body = await request.clone().json();
        if (body && typeof body[CSRF_FORM_FIELD] === 'string') {
          return body[CSRF_FORM_FIELD];
        }
      }
    } catch {
      // Failed to parse body, continue without token
    }
  }
  
  return null;
}

/**
 * CSRF validation error
 */
export class CSRFValidationError extends Error {
  constructor(message = 'Invalid CSRF token') {
    super(message);
    this.name = 'CSRFValidationError';
  }
}

/**
 * Require valid CSRF token - throws if invalid
 * 
 * Use this in Server Actions and API routes that modify data.
 * 
 * @example
 * // In a Server Action:
 * export async function updateProduct(formData: FormData) {
 *   await requireCSRFToken();
 *   // ... update logic
 * }
 */
export async function requireCSRFToken(request?: Request): Promise<void> {
  const token = await extractCSRFToken(request);
  const isValid = await validateCSRFToken(token);
  
  if (!isValid) {
    throw new CSRFValidationError();
  }
}

/**
 * CSRF protection middleware for API routes
 * 
 * Wraps an API handler with CSRF validation.
 * Only applies to state-changing methods (POST, PUT, PATCH, DELETE).
 * 
 * @example
 * // In an API route:
 * export const POST = withCSRFProtection(async (request) => {
 *   // Handler logic - CSRF already validated
 * });
 */
export function withCSRFProtection<T>(
  handler: (request: Request) => Promise<T>
): (request: Request) => Promise<T | Response> {
  return async (request: Request) => {
    const method = request.method.toUpperCase();
    
    // Only validate state-changing methods
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      try {
        await requireCSRFToken(request);
      } catch (error) {
        if (error instanceof CSRFValidationError) {
          return new Response(
            JSON.stringify({ error: 'Invalid CSRF token' }),
            {
              status: 403,
              headers: { 'Content-Type': 'application/json' },
            }
          );
        }
        throw error;
      }
    }
    
    return handler(request);
  };
}

/**
 * Higher-order function for Server Actions with CSRF protection
 * 
 * @example
 * export const updateProduct = withCSRFAction(async (data: ProductData) => {
 *   // Action logic - CSRF already validated
 * });
 */
export function withCSRFAction<TArgs extends unknown[], TResult>(
  action: (...args: TArgs) => Promise<TResult>
): (...args: TArgs) => Promise<TResult> {
  return async (...args: TArgs) => {
    await requireCSRFToken();
    return action(...args);
  };
}

/**
 * React hook-compatible CSRF token getter
 * 
 * For use in Server Components to pass token to Client Components.
 * 
 * @example
 * // In a Server Component:
 * export default async function Page() {
 *   const csrfToken = await getCSRFTokenForClient();
 *   return <ClientForm csrfToken={csrfToken} />;
 * }
 */
export async function getCSRFTokenForClient(): Promise<string> {
  return getOrCreateCSRFToken();
}

/**
 * Regenerate CSRF token (e.g., after login)
 * 
 * Should be called after authentication state changes
 * to prevent session fixation attacks.
 */
export async function regenerateCSRFToken(): Promise<string> {
  const cookieStore = await cookies();
  
  // Delete old token
  cookieStore.delete(CSRF_COOKIE_NAME);
  
  // Generate new token
  const token = generateCSRFToken();
  
  cookieStore.set(CSRF_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: TOKEN_EXPIRY_MS / 1000,
    path: '/',
  });
  
  return token;
}

