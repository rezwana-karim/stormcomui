/**
 * Cart Session ID Management
 * 
 * Generates and manages persistent session IDs for guest cart tracking.
 * Session ID is stored in a cookie and used to link frontend cart with database.
 */

import { nanoid } from 'nanoid';

export const CART_SESSION_COOKIE_NAME = 'cart_session_id';
const SESSION_ID_LENGTH = 32;
const COOKIE_MAX_AGE = 30 * 24 * 60 * 60; // 30 days in seconds

/**
 * Get or create cart session ID
 * @returns Session ID string
 */
export function getOrCreateCartSessionId(): string {
  // Check if running in browser
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return '';
  }

  // Try to get existing session ID from cookie
  const existingId = getCookie(CART_SESSION_COOKIE_NAME);
  
  if (existingId) {
    return existingId;
  }

  // Generate new session ID
  const newId = nanoid(SESSION_ID_LENGTH);
  
  // Store in cookie (30 days expiry, SameSite=Lax for security)
  setCookie(CART_SESSION_COOKIE_NAME, newId, {
    maxAge: COOKIE_MAX_AGE,
    path: '/',
    sameSite: 'lax',
  });

  return newId;
}

/**
 * Get cart session ID without creating new one
 * @returns Session ID if exists, empty string otherwise
 */
export function getCartSessionId(): string {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return '';
  }

  return getCookie(CART_SESSION_COOKIE_NAME) || '';
}

/**
 * Clear cart session ID (used when cart is cleared or order completed)
 */
export function clearCartSessionId(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  deleteCookie(CART_SESSION_COOKIE_NAME);
}

// ============================================================================
// Cookie Utilities
// ============================================================================

interface CookieOptions {
  maxAge?: number;
  expires?: Date;
  path?: string;
  domain?: string;
  secure?: boolean;
  sameSite?: 'strict' | 'lax' | 'none';
}

function getCookie(name: string): string | null {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  
  if (parts.length === 2) {
    const cookieValue = parts.pop()?.split(';').shift();
    return cookieValue || null;
  }
  
  return null;
}

function setCookie(name: string, value: string, options: CookieOptions = {}): void {
  let cookieString = `${name}=${value}`;

  if (options.maxAge) {
    cookieString += `; Max-Age=${options.maxAge}`;
  }

  if (options.expires) {
    cookieString += `; Expires=${options.expires.toUTCString()}`;
  }

  if (options.path) {
    cookieString += `; Path=${options.path}`;
  }

  if (options.domain) {
    cookieString += `; Domain=${options.domain}`;
  }

  if (options.secure) {
    cookieString += '; Secure';
  }

  if (options.sameSite) {
    cookieString += `; SameSite=${options.sameSite}`;
  }

  document.cookie = cookieString;
}

function deleteCookie(name: string): void {
  document.cookie = `${name}=; Max-Age=0; Path=/`;
}
