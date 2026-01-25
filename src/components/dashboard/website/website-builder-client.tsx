"use client";

/**
 * Website Builder Client Component
 * 
 * Client-side component for the website builder dashboard.
 * Uses store context for store selection and displays quick actions.
 */

import Link from 'next/link';
import { useStore } from '@/components/store-context';
import { WebsiteBuilderHeader, StoreStatusCard } from '@/components/dashboard/website/website-builder-header';
import { 
  IconTemplate,
  IconPalette,
  IconBrush,
  IconEye,
  IconArrowRight,
  IconShoppingBag,
} from '@tabler/icons-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function WebsiteBuilderClient() {
  const { store, isLoading } = useStore();

  const quickActions = [
    {
      title: 'Choose Template',
      description: 'Browse templates organized by category',
      href: '/dashboard/website/templates',
      icon: IconTemplate,
      color: 'bg-blue-500',
    },
    {
      title: 'E-commerce',
      description: 'Customize categories, products, and cart',
      href: '/dashboard/website/ecommerce',
      icon: IconShoppingBag,
      color: 'bg-emerald-500',
    },
    {
      title: 'Customize Theme',
      description: 'Edit colors, fonts, and layout',
      href: store ? `/dashboard/stores/${store.id}/appearance` : '/dashboard/website/theme',
      icon: IconPalette,
      color: 'bg-purple-500',
    },
    {
      title: 'Edit Sections',
      description: 'Manage hero, products, and content',
      href: store ? `/dashboard/stores/${store.id}/appearance` : '/dashboard/website/customize',
      icon: IconBrush,
      color: 'bg-green-500',
    },
    {
      title: 'Preview Site',
      description: 'See how your storefront looks',
      href: '/dashboard/website/preview',
      icon: IconEye,
      color: 'bg-orange-500',
    },
  ];

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div className="flex justify-between">
          <div>
            <Skeleton className="h-10 w-64" />
            <Skeleton className="h-4 w-96 mt-2" />
          </div>
          <Skeleton className="h-10 w-[200px]" />
        </div>
        <Skeleton className="h-24 w-full" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {[1, 2, 3, 4, 5].map((i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-10 w-10 rounded-lg" />
                <Skeleton className="h-6 w-32 mt-2" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-4 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header with Store Selector */}
      <WebsiteBuilderHeader 
        title="Website Builder"
        description="Design and customize your storefront in minutes"
      />

      {/* Current Store Status */}
      <StoreStatusCard />

      {/* Quick Actions */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {quickActions.map((action) => (
            <Link 
              key={action.title} 
              href={action.href}
              className="group"
            >
              <Card className="h-full transition-all hover:shadow-md hover:border-primary/50 group-hover:bg-muted/50">
                <CardHeader className="pb-2">
                  <div className={`w-10 h-10 rounded-lg ${action.color} flex items-center justify-center text-white mb-2`}>
                    <action.icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    {action.title}
                    <IconArrowRight className="h-4 w-4 opacity-0 -translate-x-2 transition-all group-hover:opacity-100 group-hover:translate-x-0" />
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>{action.description}</CardDescription>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>

      {/* Getting Started Guide */}
      <Card>
        <CardHeader>
          <CardTitle>Getting Started</CardTitle>
          <CardDescription>
            Follow these steps to set up your storefront
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="space-y-4">
            <li className="flex items-start gap-4">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
                1
              </div>
              <div>
                <h4 className="font-medium">Choose a Template</h4>
                <p className="text-sm text-muted-foreground">
                  Browse our collection of professionally designed templates organized by industry
                </p>
              </div>
            </li>
            <li className="flex items-start gap-4">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
                2
              </div>
              <div>
                <h4 className="font-medium">Customize Your Design</h4>
                <p className="text-sm text-muted-foreground">
                  Adjust colors, fonts, and layout to match your brand identity
                </p>
              </div>
            </li>
            <li className="flex items-start gap-4">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
                3
              </div>
              <div>
                <h4 className="font-medium">Add Your Products</h4>
                <p className="text-sm text-muted-foreground">
                  Upload products, set prices, and organize them into categories
                </p>
              </div>
            </li>
            <li className="flex items-start gap-4">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
                4
              </div>
              <div>
                <h4 className="font-medium">Preview and Launch</h4>
                <p className="text-sm text-muted-foreground">
                  Preview your storefront and publish it when you&apos;re ready
                </p>
              </div>
            </li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
