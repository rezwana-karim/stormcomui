import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

/**
 * Storefront Zone — Root Layout
 *
 * Minimal root layout for the storefront zone.
 * Per-tenant theming is applied at the /store/[slug]/layout.tsx level.
 */
export const metadata: Metadata = {
  title: {
    template: "%s | StormCom Store",
    default: "StormCom Store",
  },
  description: "Powered by StormCom — Modern Multi-Tenant E-Commerce",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${GeistSans.variable} ${GeistMono.variable} font-sans antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
