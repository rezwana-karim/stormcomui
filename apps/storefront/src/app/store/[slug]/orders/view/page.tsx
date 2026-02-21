import { Metadata } from 'next';
import { OrderViewClient } from '@/components/storefront/order-view-client';
import { Suspense } from 'react';
import { Loader2 } from 'lucide-react';

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: `Order Details | ${slug}`,
    description: 'View your order details and download invoice',
  };
}

function LoadingFallback() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
    </div>
  );
}

export default async function OrderViewPage({ params }: Props) {
  const { slug } = await params;

  return (
    <Suspense fallback={<LoadingFallback />}>
      <OrderViewClient storeSlug={slug} />
    </Suspense>
  );
}
