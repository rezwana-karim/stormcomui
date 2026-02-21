import { Metadata } from 'next';
import { OrderTrackingForm } from '@/components/storefront/order-tracking-form';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { getStoreUrlPrefix, buildStoreUrl } from '@/lib/store-url';

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: `Track Your Order | ${slug}`,
    description: 'Track your order status and download invoice',
  };
}

export default async function OrderTrackingPage({ params }: Props) {
  const { slug } = await params;
  const prefix = await getStoreUrlPrefix(slug);

  return (
    <div className="container mx-auto px-4 py-8 min-h-screen">
      <div className="mb-6">
        <Link href={buildStoreUrl(prefix, "/")}>
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Store
          </Button>
        </Link>
      </div>

      <div className="flex flex-col items-center justify-center space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold">Order Tracking</h1>
          <p className="text-muted-foreground">
            Check your order status and download your invoice
          </p>
        </div>

        <OrderTrackingForm storeSlug={slug} />
      </div>
    </div>
  );
}
