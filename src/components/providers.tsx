"use client";

import { SessionProvider } from "next-auth/react";
import { ReactNode } from "react";
import { StoreProvider } from "@/components/store-context";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <StoreProvider>
        {children}
      </StoreProvider>
    </SessionProvider>
  );
}
