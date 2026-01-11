/**
 * Vitest Global Type Declarations
 * 
 * This file provides type definitions for Vitest globals when using globals: true
 */

/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import type { TestingLibraryMatchers } from '@testing-library/jest-dom/matchers';

declare global {
  namespace Vi {
    type Assertion<T = unknown> = TestingLibraryMatchers<T, void>;
    type AsymmetricMatchersContaining = TestingLibraryMatchers<unknown, void>;
  }
}

export {};
