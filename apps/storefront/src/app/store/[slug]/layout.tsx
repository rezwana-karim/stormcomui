import { Suspense } from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { StoreHeader } from "@/components/storefront/store-header";
import { StoreFooter } from "@/components/storefront/store-footer";
import { PreviewBridgeLoader } from "@/components/storefront/preview-bridge-loader";
import { StoreUrlProvider } from "@/components/storefront/store-url-provider";
import {
  resolveStorefrontStore,
  getStorefrontHeaders,
} from "@/lib/storefront/server/resolve-storefront-store";
import { parseStorefrontConfig } from "@/lib/storefront/defaults";
import { generateThemeStyleTag, generateCustomCSSTag } from "@/lib/storefront/theme-css";

interface StoreLayoutProps {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
): Promise<Metadata> {
  const { slug } = await params;
  const { storeName } = await getStorefrontHeaders(slug);

  if (storeName) {
    return {
      title: {
        default: storeName,
        template: `%s | ${storeName}`,
      },
      description: `Shop at ${storeName} - Powered by StormCom`,
    };
  }

  const store = await prisma.store.findFirst({
    where: { slug, deletedAt: null },
    select: { name: true, description: true },
  });

  if (!store) {
    return { title: "Store Not Found" };
  }

  return {
    title: {
      default: store.name,
      template: `%s | ${store.name}`,
    },
    description: store.description || `Shop at ${store.name} - Powered by StormCom`,
  };
}

export default async function StoreLayout({
  children,
  params,
}: StoreLayoutProps) {
  const { slug } = await params;
  const { accessMode } = await getStorefrontHeaders(slug);

  const store = await resolveStorefrontStore(slug, {
    id: true,
    name: true,
    slug: true,
    logo: true,
    description: true,
    email: true,
    phone: true,
    address: true,
    city: true,
    state: true,
    postalCode: true,
    website: true,
    currency: true,
    storefrontConfig: true,
    organization: { select: { name: true, image: true } },
    categories: {
      where: { isPublished: true, deletedAt: null, parentId: null },
      orderBy: { sortOrder: "asc" },
      take: 10,
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        image: true,
      },
    },
  });

  const config = parseStorefrontConfig(store.storefrontConfig, store.name);
  const themeCSS = generateThemeStyleTag(config.theme);
  const customCSS = generateCustomCSSTag(config.theme.customCSS);

  const isSubdomainAccess = accessMode === "subdomain";
  const urlPrefix = isSubdomainAccess ? "" : `/store/${store.slug}`;

  return (
    <StoreUrlProvider
      prefix={urlPrefix}
      slug={store.slug}
      currency={config.currency}
      currencyCode={store.currency ?? undefined}
      footer={config.footer}
    >
      <div className="min-h-screen flex flex-col" data-storefront-root>
        {/* Theme CSS variables — applied globally for all routes */}
        {themeCSS && (
          <style
            id="stormcom-theme-overrides"
            dangerouslySetInnerHTML={{ __html: themeCSS }}
          />
        )}
        {customCSS && (
          <style
            id="stormcom-custom-css"
            dangerouslySetInnerHTML={{ __html: customCSS }}
          />
        )}

        <StoreHeader
          store={{
            name: store.name,
            slug: store.slug,
            logo: store.logo,
            description: store.description,
          }}
          categories={store.categories}
          announcement={config.announcement?.enabled ? config.announcement.message : null}
          announcementLink={config.announcement?.link}
        />

        <main className="flex-1">{children}</main>

        <StoreFooter
          store={{
            name: store.name,
            slug: store.slug,
            description: store.description,
            email: store.email,
            phone: store.phone,
            address: store.address,
            city: store.city,
            state: store.state,
            postalCode: store.postalCode,
            website: store.website,
          }}
          footerConfig={config.footer}
        />

        <Suspense>
          <PreviewBridgeLoader />
        </Suspense>
      </div>
    </StoreUrlProvider>
  );
}
