import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

/**
 * Facebook Checkout URL Handler
 * 
 * This is a CRITICAL endpoint required for Facebook Shops to function.
 * When customers click "Buy Now" on Facebook/Instagram, they are redirected here.
 * 
 * Meta Documentation:
 * https://developers.facebook.com/docs/commerce-platform/checkout-url-setup
 * 
 * Required Parameters:
 * - products: Comma-separated product IDs with quantities (format: id1:qty1,id2:qty2)
 * - coupon: Optional coupon code
 * - cart_origin: Origin of the cart (facebook, instagram, meta_shops)
 * - utm_*: UTM tracking parameters (utm_source, utm_medium, utm_campaign, utm_term, utm_content)
 * 
 * Flow:
 * 1. Parse and validate checkout URL parameters
 * 2. Verify products exist and are active
 * 3. Log checkout session for analytics
 * 4. Redirect to storefront with cart parameters
 */

interface CheckoutProduct {
  id: string;
  quantity: number;
}

interface CheckoutParams {
  products: CheckoutProduct[];
  coupon?: string;
  cartOrigin: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  utmContent?: string;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    // Parse products parameter (format: product1_id:quantity1,product2_id:quantity2)
    const productsParam = searchParams.get('products');
    if (!productsParam) {
      return NextResponse.redirect(
        new URL('/store-not-found?error=missing_products', request.url)
      );
    }

    const products: CheckoutProduct[] = productsParam.split(',').map((item) => {
      const [id, quantity] = item.split(':');
      return {
        id: id.trim(),
        quantity: parseInt(quantity || '1', 10),
      };
    });

    // Parse optional parameters
    const coupon = searchParams.get('coupon') || undefined;
    const cartOrigin = searchParams.get('cart_origin') || 'facebook';
    
    // UTM parameters for tracking
    const utmSource = searchParams.get('utm_source') || undefined;
    const utmMedium = searchParams.get('utm_medium') || undefined;
    const utmCampaign = searchParams.get('utm_campaign') || undefined;
    const utmTerm = searchParams.get('utm_term') || undefined;
    const utmContent = searchParams.get('utm_content') || undefined;

    const checkoutParams: CheckoutParams = {
      products,
      coupon,
      cartOrigin,
      utmSource,
      utmMedium,
      utmCampaign,
      utmTerm,
      utmContent,
    };

    // Find products in database
    const productIds = products.map((p) => p.id);
    const dbProducts = await prisma.product.findMany({
      where: {
        id: { in: productIds },
        status: 'ACTIVE', // Use ProductStatus enum value
        deletedAt: null,
      },
      include: {
        store: true,
      },
    });

    if (dbProducts.length === 0) {
      return NextResponse.redirect(
        new URL('/store-not-found?error=products_not_found', request.url)
      );
    }

    // Use the first product's store for the checkout
    const store = dbProducts[0].store;
    if (!store) {
      return NextResponse.redirect(
        new URL('/store-not-found?error=store_not_found', request.url)
      );
    }

    // Log checkout session for analytics
    try {
      await prisma.facebookCheckoutSession.create({
        data: {
          storeId: store.id,
          sessionId: crypto.randomUUID(),
          products: JSON.stringify(checkoutParams.products),
          coupon: checkoutParams.coupon,
          cartOrigin: checkoutParams.cartOrigin,
          utmParams: JSON.stringify({
            source: checkoutParams.utmSource,
            medium: checkoutParams.utmMedium,
            campaign: checkoutParams.utmCampaign,
            term: checkoutParams.utmTerm,
            content: checkoutParams.utmContent,
          }),
        },
      });
    } catch (error) {
      // Non-critical - log but don't fail
      console.error('Failed to log checkout session:', error);
    }

    // Build redirect URL with product information
    // Format: /store/{slug}/products/{first-product-slug}?from=facebook&add_to_cart=true
    const redirectUrl = new URL(`/store/${store.slug}/products/${dbProducts[0].slug}`, request.url);
    redirectUrl.searchParams.set('from', 'facebook');
    redirectUrl.searchParams.set('add_to_cart', 'true');
    
    // Add quantity if specified
    if (products[0] && products[0].quantity > 1) {
      redirectUrl.searchParams.set('quantity', products[0].quantity.toString());
    }
    
    // Add coupon if provided
    if (coupon) {
      redirectUrl.searchParams.set('coupon', coupon);
    }
    
    // Add multiple products as URL parameters if more than one
    if (products.length > 1) {
      const additionalProducts = products.slice(1).map((p) => `${p.id}:${p.quantity}`).join(',');
      redirectUrl.searchParams.set('also_add', additionalProducts);
    }

    return NextResponse.redirect(redirectUrl);
  } catch (error) {
    console.error('Facebook checkout URL error:', error);

    // Redirect to error page
    return NextResponse.redirect(
      new URL(
        '/store-not-found?error=checkout_failed',
        request.url
      )
    );
  }
}

