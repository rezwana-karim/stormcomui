// src/app/track/order/[orderId]/page.tsx
// Order tracking results page - shows order status and tracking info

import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Package, Clock, Truck, CheckCircle2, XCircle, Phone, Mail, Home, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';

interface TrackingPageProps {
  params: Promise<{ orderId: string }>;
}

function getStatusColor(status: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  const lowerStatus = status.toLowerCase();
  if (lowerStatus.includes('delivered')) return 'default';
  if (lowerStatus.includes('failed') || lowerStatus.includes('cancelled')) return 'destructive';
  if (lowerStatus.includes('transit') || lowerStatus.includes('way') || lowerStatus.includes('shipped')) return 'secondary';
  return 'outline';
}

function getStatusIcon(status: string) {
  const lowerStatus = status.toLowerCase();
  if (lowerStatus.includes('delivered')) return <CheckCircle2 className="h-5 w-5 text-green-600" />;
  if (lowerStatus.includes('failed') || lowerStatus.includes('cancelled')) return <XCircle className="h-5 w-5 text-red-600" />;
  if (lowerStatus.includes('transit') || lowerStatus.includes('way') || lowerStatus.includes('shipped')) return <Truck className="h-5 w-5 text-blue-600" />;
  return <Package className="h-5 w-5 text-gray-600" />;
}

export default async function OrderTrackingPage({ params }: TrackingPageProps) {
  const { orderId } = await params;

  // Find order by ID
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      store: {
        select: {
          name: true,
          organizationId: true,
          slug: true,
        },
      },
      items: {
        select: {
          id: true,
          productName: true,
          variantName: true,
          quantity: true,
          price: true,
          subtotal: true,
          image: true,
        },
      },
    },
  });

  if (!order) {
    notFound();
  }

  // Try to fetch Pathao tracking if consignment ID exists  
  // Note: Pathao fields not yet in database, will be added in future migration
  let pathaoTracking: Record<string, unknown> | undefined;
  // Temporarily disabled until pathaoConsignmentId is added to database
  // if (order.pathaoConsignmentId) {
  //   try {
  //     const pathaoService = await getPathaoService(order.store.organizationId);
  //     pathaoTracking = await pathaoService.trackOrder(order.pathaoConsignmentId);
  //   } catch (error) {
  //     console.error('Failed to fetch Pathao tracking info:', error);
  //     // Continue without Pathao tracking - show order status only
  //   }
  // }

  // Parse shipping address
  let shippingAddress;
  try {
    shippingAddress = typeof order.shippingAddress === 'string' 
      ? JSON.parse(order.shippingAddress) 
      : order.shippingAddress;
  } catch {
    shippingAddress = null;
  }

  // Display status from Pathao if available, otherwise use order status
  const currentStatus = (pathaoTracking?.order_status as string | undefined) || order.status;

  return (
    <div className="container max-w-3xl py-8 px-4">
      {/* Back Button */}
      <div className="mb-6">
        <Link href="/track">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Track Another Order
          </Button>
        </Link>
      </div>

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
                <p className="text-sm text-muted-foreground">Order Number</p>
                <p className="font-mono font-medium">{order.orderNumber}</p>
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
              {/* Pathao fields temporarily disabled - will be added in migration */}
              {/* {order.pathaoConsignmentId && (
                <div>
                  <p className="text-sm text-muted-foreground">Tracking Number</p>
                  <p className="font-mono font-medium text-sm">{order.pathaoConsignmentId}</p>
                </div>
              )} */}
              <div>
                <p className="text-sm text-muted-foreground">Total Amount</p>
                <p className="font-medium">৳{order.totalAmount.toFixed(2)}</p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t">
              <span className="text-sm text-muted-foreground">Current Status</span>
              <div className="flex items-center gap-2">
                {getStatusIcon(currentStatus)}
                <Badge variant={getStatusColor(currentStatus)}>
                  {currentStatus.replace(/_/g, ' ')}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Order Items */}
        <Card>
          <CardHeader>
            <CardTitle>Order Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {order.items.map((item) => (
                <div key={item.id} className="flex gap-3 pb-3 border-b last:border-0 last:pb-0">
                  {item.image && (
                    <div className="flex-shrink-0">
                      <Image
                        src={item.image}
                        alt={item.productName}
                        width={64}
                        height={64}
                        className="h-16 w-16 rounded object-cover"
                        unoptimized
                      />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{item.productName}</p>
                    {item.variantName && (
                      <p className="text-sm text-muted-foreground">{item.variantName}</p>
                    )}
                    <p className="text-sm text-muted-foreground">
                      Qty: {item.quantity} × ৳{item.price.toFixed(2)}
                    </p>
                  </div>
                  <div className="flex-shrink-0 text-right">
                    <p className="font-medium">৳{item.subtotal.toFixed(2)}</p>
                  </div>
                </div>
              ))}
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
              {/* Delivered */}
              {((pathaoTracking?.delivered_at as string | undefined) || order.deliveredAt) && (
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-1">
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">Delivered</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(
                        (pathaoTracking?.delivered_at as string) || order.deliveredAt!
                      ).toLocaleString('en-US', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </p>
                  </div>
                </div>
              )}

              {/* In Transit / Shipped */}
              {((pathaoTracking?.picked_at as string | undefined) || order.shippedAt) && (
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-1">
                    <Truck className="h-5 w-5 text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">In Transit</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(
                        (pathaoTracking?.picked_at as string) || order.shippedAt!
                      ).toLocaleString('en-US', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </p>
                  </div>
                </div>
              )}

              {/* Order Created */}
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 mt-1">
                  <Package className="h-5 w-5 text-gray-600" />
                </div>
                <div className="flex-1">
                  <p className="font-medium">Order Placed</p>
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

        {/* Delivery Address */}
        {shippingAddress && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Home className="h-5 w-5" />
                Delivery Address
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                {order.customerName && (
                  <p className="font-medium">{order.customerName}</p>
                )}
                <p>{shippingAddress.address}</p>
                <p>
                  {shippingAddress.city}
                  {shippingAddress.state && `, ${shippingAddress.state}`} {shippingAddress.postalCode}
                </p>
                <p>{shippingAddress.country}</p>
                {order.customerPhone && (
                  <p className="flex items-center gap-2 pt-2">
                    <Phone className="h-4 w-4" />
                    {order.customerPhone}
                  </p>
                )}
                {order.customerEmail && (
                  <p className="flex items-center gap-2">
                    <Mail className="h-4 w-4" />
                    {order.customerEmail}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Estimated Delivery */}
        {order.estimatedDelivery && !order.deliveredAt && (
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

        {/* External Pathao Link - temporarily disabled */}
        {/* {order.pathaoConsignmentId && (
          <div className="pt-4 text-center">
            <a
              href={`https://pathao.com/track/${order.pathaoConsignmentId}`}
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
        )} */}
      </div>
    </div>
  );
}
