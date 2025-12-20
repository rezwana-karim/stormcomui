// src/app/track/[consignmentId]/page.tsx
// Public order tracking page

import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getPathaoService } from '@/lib/services/pathao.service';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Package, MapPin, Phone, Clock, Truck, CheckCircle2, XCircle } from 'lucide-react';

interface TrackingPageProps {
  params: Promise<{ consignmentId: string }>;
}

function getStatusColor(status: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  const lowerStatus = status.toLowerCase();
  if (lowerStatus.includes('delivered')) return 'default';
  if (lowerStatus.includes('failed') || lowerStatus.includes('cancelled')) return 'destructive';
  if (lowerStatus.includes('transit') || lowerStatus.includes('way')) return 'secondary';
  return 'outline';
}

function getStatusIcon(status: string) {
  const lowerStatus = status.toLowerCase();
  if (lowerStatus.includes('delivered')) return <CheckCircle2 className="h-5 w-5 text-green-600" />;
  if (lowerStatus.includes('failed') || lowerStatus.includes('cancelled')) return <XCircle className="h-5 w-5 text-red-600" />;
  if (lowerStatus.includes('transit') || lowerStatus.includes('way')) return <Truck className="h-5 w-5 text-blue-600" />;
  return <Package className="h-5 w-5 text-gray-600" />;
}

export default async function TrackingPage({ params }: TrackingPageProps) {
  const { consignmentId } = await params;

  // Find order
  const order = await prisma.order.findFirst({
    where: { trackingNumber: consignmentId },
    include: {
      store: {
        select: {
          name: true,
          organizationId: true,
        },
      },
    },
  });

  if (!order) {
    notFound();
  }

  let tracking;
  try {
    // Track consignment using trackOrder method
    const pathaoService = await getPathaoService(order.store.organizationId);
    tracking = await pathaoService.trackOrder(consignmentId);
  } catch (error) {
    console.error('Failed to fetch tracking info:', error);
    tracking = {
      order_status: order.shippingStatus || 'PENDING',
      order_status_slug: 'pending',
      picked_at: null,
      delivered_at: order.deliveredAt?.toISOString() || null,
    };
  }

  return (
    <div className="container max-w-3xl py-8 px-4">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Track Your Order</h1>
        <p className="text-muted-foreground">
          Order from {order.store.name}
        </p>
      </div>

      <div className="space-y-6">
        {/* Order Information Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Order #{order.orderNumber}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Tracking Number</p>
                <p className="font-mono font-medium">{consignmentId}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Order Date</p>
                <p className="font-medium">
                  {new Date(order.createdAt).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t">
              <span className="text-sm text-muted-foreground">Current Status</span>
              <div className="flex items-center gap-2">
                {getStatusIcon(tracking.order_status)}
                <Badge variant={getStatusColor(tracking.order_status)}>
                  {tracking.order_status_slug?.replace(/_/g, ' ') || tracking.order_status}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tracking Timeline */}
        <Card>
          <CardHeader>
            <CardTitle>Tracking Timeline</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {tracking.delivered_at && (
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-1">
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">Delivered</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(tracking.delivered_at).toLocaleString('en-US', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </p>
                  </div>
                </div>
              )}

              {tracking.picked_at && (
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-1">
                    <Truck className="h-5 w-5 text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">Picked Up</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(tracking.picked_at).toLocaleString('en-US', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 mt-1">
                  <Package className="h-5 w-5 text-gray-600" />
                </div>
                <div className="flex-1">
                  <p className="font-medium">Order Created</p>
                  <p className="text-sm text-muted-foreground">
                    {new Date(order.createdAt).toLocaleString('en-US', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recipient Info Card - only show if we have full tracking info */}
        {'recipient_name' in tracking && tracking.recipient_name && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Delivery Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div>
                <p className="text-sm text-muted-foreground">Recipient</p>
                <p className="font-medium">{tracking.recipient_name}</p>
              </div>
              {'recipient_phone' in tracking && tracking.recipient_phone && (
                <div>
                  <p className="text-sm text-muted-foreground">Phone</p>
                  <p className="font-medium">{tracking.recipient_phone}</p>
                </div>
              )}
              {'recipient_address' in tracking && tracking.recipient_address && (
                <div>
                  <p className="text-sm text-muted-foreground">Address</p>
                  <p className="font-medium">{tracking.recipient_address}</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Estimated Delivery */}
        {order.estimatedDelivery && !tracking.delivered_at && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Estimated Delivery
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="font-medium">
                {new Date(order.estimatedDelivery).toLocaleDateString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </p>
            </CardContent>
          </Card>
        )}

        {/* External Link */}
        <div className="pt-4 text-center">
          <a
            href={`https://pathao.com/track/${consignmentId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-primary hover:underline"
          >
            <MapPin className="h-4 w-4" />
            View on Pathao Website
            <svg
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
              />
            </svg>
          </a>
        </div>
      </div>
    </div>
  );
}
