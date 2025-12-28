"use client";

import * as React from "react";

interface ClientOnlyProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * ClientOnly wrapper that prevents hydration mismatches by only rendering
 * children on the client side after hydration is complete.
 * 
 * Use this to wrap components that:
 * - Use browser-only APIs
 * - Have dynamic content that differs between SSR and client
 * - Contain Radix UI components that generate IDs
 */
export function ClientOnly({ children, fallback = null }: ClientOnlyProps) {
  const [isMounted, setIsMounted] = React.useState(false);

  React.useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
