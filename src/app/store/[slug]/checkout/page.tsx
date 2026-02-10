"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useForm, Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ArrowLeft, Check, CreditCard, Loader2, Banknote, Smartphone, Building2, Truck, MapPin } from "lucide-react";
import Link from "next/link";
import { useCart, type DeliveryLocation } from "@/lib/stores/cart-store";
import { toast } from "sonner";
import { PathaoAddressSelector } from "@/components/shipping/pathao-address-selector";

// Payment method options
const PAYMENT_METHODS = [
  {
    id: "CASH_ON_DELIVERY",
    label: "Cash on Delivery",
    description: "Pay when you receive your order",
    icon: Banknote,
    available: true,
    placeholder: false,
  },
  {
    id: "CREDIT_CARD",
    label: "Credit/Debit Card",
    description: "Stripe payment gateway",
    icon: CreditCard,
    available: false, // Placeholder - not yet implemented
    placeholder: true,
  },
  {
    id: "MOBILE_BANKING",
    label: "Mobile Banking",
    description: "bKash, Nagad, Rocket",
    icon: Smartphone,
    available: false, // Placeholder - not yet implemented
    placeholder: true,
  },
  {
    id: "BANK_TRANSFER",
    label: "Bank Transfer",
    description: "Direct bank transfer",
    icon: Building2,
    available: false, // Placeholder - not yet implemented
    placeholder: true,
  },
] as const;

// Checkout form validation schema
const checkoutSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  // Phone validation: at least 10 digits, allows +, spaces, dashes, parentheses
  phone: z.string().regex(/^\+?[\d\s\-()]{10,}$/, "Please enter a valid phone number (e.g., +1 555-123-4567)"),
  
  // Delivery Location (Required for courier pricing)
  deliveryLocation: z.enum(["inside_dhaka", "outside_dhaka"]).describe("Please select a delivery location"),
  
  // Shipping Address
  shippingAddress: z.string().min(5, "Address is required"),
  shippingCity: z.string().min(1, "City is required"),
  shippingState: z.string().min(1, "State/Province is required"),
  shippingPostalCode: z.string().min(3, "Postal code is required"),
  shippingCountry: z.string().min(2, "Country is required"),
  
  // Pathao delivery location (required for Bangladesh orders)
  pathaoCityId: z.number().nullable().optional(),
  pathaoCityName: z.string().optional(),
  pathaoZoneId: z.number().nullable().optional(),
  pathaoZoneName: z.string().optional(),
  pathaoAreaId: z.number().nullable().optional(),
  pathaoAreaName: z.string().optional(),
  
  // Billing same as shipping
  billingSameAsShipping: z.boolean().default(true),
  
  // Optional billing address (required if billingSameAsShipping is false)
  billingAddress: z.string().optional(),
  billingCity: z.string().optional(),
  billingState: z.string().optional(),
  billingPostalCode: z.string().optional(),
  billingCountry: z.string().optional(),
  
  // Payment method
  paymentMethod: z.enum(["CASH_ON_DELIVERY", "CREDIT_CARD", "MOBILE_BANKING", "BANK_TRANSFER"]).default("CASH_ON_DELIVERY"),
  
  // Discount code (optional)
  discountCode: z.string().optional(),
}).refine((data) => {
  // If billing is different, require billing fields
  if (!data.billingSameAsShipping) {
    return !!(
      data.billingAddress &&
      data.billingCity &&
      data.billingState &&
      data.billingPostalCode &&
      data.billingCountry
    );
  }
  return true;
}, {
  message: "Billing address is required when different from shipping",
  path: ["billingAddress"],
});

type CheckoutFormData = z.infer<typeof checkoutSchema>;

/**
 * Checkout page with form validation and order creation
 */
export default function CheckoutPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const storeSlug = params.slug;
  
  // Use Zustand selectors for proper reactive subscriptions
  // (destructuring pattern doesn't create reactive subscriptions in Next.js)
  const items = useCart((state) => state.items);
  const setStoreSlug = useCart((state) => state.setStoreSlug);
  const clearCart = useCart((state) => state.clearCart);
  const getSubtotal = useCart((state) => state.getSubtotal);
  const getCourierTotal = useCart((state) => state.getCourierTotal);
  const getTotal = useCart((state) => state.getTotal);
  const deliveryLocation = useCart((state) => state.deliveryLocation);
  const setDeliveryLocation = useCart((state) => state.setDeliveryLocation);
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [isOrderCompleted, setIsOrderCompleted] = useState(false);
  const [storeData, setStoreData] = useState<{ organizationId: string; id: string } | null>(null);
  const [pathaoAddress, setPathaoAddress] = useState<{
    cityId: number | null;
    cityName: string;
    zoneId: number | null;
    zoneName: string;
    areaId: number | null;
    areaName: string;
  }>({
    cityId: null,
    cityName: '',
    zoneId: null,
    zoneName: '',
    areaId: null,
    areaName: '',
  });
  
  // Coupon state
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    name: string;
    discount: number;
  } | null>(null);
  const [isCouponValidating, setIsCouponValidating] = useState(false);

  // Initialize store slug
  useEffect(() => {
    setStoreSlug(storeSlug);
  }, [storeSlug, setStoreSlug]);

  // Fetch store data for organizationId
  useEffect(() => {
    const fetchStoreData = async () => {
      try {
        const response = await fetch(`/api/store/${storeSlug}`);
        if (response.ok) {
          const data = await response.json();
          setStoreData({ 
            organizationId: data.store.organizationId,
            id: data.store.id,
          });
        }
      } catch (error) {
        console.error('Failed to fetch store data:', error);
      }
    };
    fetchStoreData();
  }, [storeSlug]);

  // Redirect if cart is empty (but not after order completion)
  useEffect(() => {
    if (items.length === 0 && !isOrderCompleted) {
      router.push(`/store/${storeSlug}/cart`);
    }
  }, [items.length, router, storeSlug, isOrderCompleted]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CheckoutFormData>({
    // Type cast needed due to version mismatch between @hookform/resolvers v5 and react-hook-form
    // See: https://github.com/react-hook-form/resolvers/issues/713
    resolver: zodResolver(checkoutSchema) as Resolver<CheckoutFormData>,
    defaultValues: {
      billingSameAsShipping: true,
      paymentMethod: "CASH_ON_DELIVERY",
      deliveryLocation: deliveryLocation ?? "inside_dhaka",
    },
  });

  const billingSameAsShipping = watch("billingSameAsShipping");
  const selectedPaymentMethod = watch("paymentMethod");
  const selectedDeliveryLocation = watch("deliveryLocation");

  // Sync delivery location with cart store
  useEffect(() => {
    if (selectedDeliveryLocation && selectedDeliveryLocation !== deliveryLocation) {
      setDeliveryLocation(selectedDeliveryLocation as DeliveryLocation);
    }
  }, [selectedDeliveryLocation, deliveryLocation, setDeliveryLocation]);

  // Check if any items have courier pricing
  const hasCourierPricing = items.some(
    (item) => (item.courierPriceInsideDhaka ?? 0) > 0 || (item.courierPriceOutsideDhaka ?? 0) > 0
  );

  // Calculate totals
  const subtotal = getSubtotal();
  const courierTotal = getCourierTotal();
  const discountAmount = appliedCoupon?.discount || 0;
  const total = Math.max(0, subtotal + courierTotal - discountAmount);
  
  // Apply coupon handler
  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) {
      toast.error('Please enter a coupon code');
      return;
    }
    
    if (!storeData?.id) {
      toast.error('Store information not loaded');
      return;
    }
    
    setIsCouponValidating(true);
    
    try {
      const productIds = items.map(item => item.productId);
      const response = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: couponCode.toUpperCase(),
          storeId: storeData.id,
          cartTotal: subtotal, // Only apply coupon to products, not shipping
          productIds,
        }),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || error.error || 'Invalid coupon code');
      }
      
      const result = await response.json();
      setAppliedCoupon({
        code: result.code,
        name: result.name || result.code,
        discount: result.discount,
      });
      toast.success(`Coupon "${result.code}" applied! You saved \u09f3${result.discount.toFixed(2)}`);
    } catch (error) {
      console.error('Coupon validation error:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to validate coupon');
    } finally {
      setIsCouponValidating(false);
    }
  };
  
  // Remove coupon handler
  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode('');
    toast.info('Coupon removed');
  };

  const onSubmit = async (data: CheckoutFormData) => {
    setIsProcessing(true);

    try {
      // Build request payload
      const requestPayload = {
        customer: {
          email: data.email,
          firstName: data.firstName,
          lastName: data.lastName,
          phone: data.phone,
        },
        shippingAddress: {
          address: data.shippingAddress,
          city: data.shippingCity,
          state: data.shippingState,
          postalCode: data.shippingPostalCode,
          country: data.shippingCountry,
          // Only include Pathao zone information if all three IDs are selected
          ...(pathaoAddress.cityId && pathaoAddress.zoneId && pathaoAddress.areaId ? {
            pathao_city_id: pathaoAddress.cityId,
            pathao_city_name: pathaoAddress.cityName,
            pathao_zone_id: pathaoAddress.zoneId,
            pathao_zone_name: pathaoAddress.zoneName,
            pathao_area_id: pathaoAddress.areaId,
            pathao_area_name: pathaoAddress.areaName,
          } : {}),
        },
        billingAddress: data.billingSameAsShipping
          ? {
              address: data.shippingAddress,
              city: data.shippingCity,
              state: data.shippingState,
              postalCode: data.shippingPostalCode,
              country: data.shippingCountry,
            }
          : {
              address: data.billingAddress || data.shippingAddress,
              city: data.billingCity || data.shippingCity,
              state: data.billingState || data.shippingState,
              postalCode: data.billingPostalCode || data.shippingPostalCode,
              country: data.billingCountry || data.shippingCountry,
            },
        items: items.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
          price: item.price,
          courierPrice: data.deliveryLocation === 'inside_dhaka'
            ? (item.courierPriceInsideDhaka ?? 0)
            : (item.courierPriceOutsideDhaka ?? 0),
        })),
        subtotal,
        taxAmount: 0,
        courierAmount: courierTotal,
        deliveryLocation: data.deliveryLocation,
        discountAmount: appliedCoupon?.discount || 0,
        discountCode: appliedCoupon?.code,
        totalAmount: total,
        paymentMethod: data.paymentMethod,
      };

      // Log detailed request for debugging
      console.log("Submitting checkout order with payload:", requestPayload);

      // Create order via API
      const response = await fetch(`/api/store/${storeSlug}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestPayload),
      });

      if (!response.ok) {
        const data = await response.json();
        let message = data.error || "Failed to create order";
        
        // Add detailed validation errors if available
        if (data.details) {
          if (Array.isArray(data.details)) {
            const detailMessages = data.details
              .map((d: { path: string; message: string }) => `${d.path}: ${d.message}`)
              .join("; ");
            message = `${message}: ${detailMessages}`;
          } else if (typeof data.details === 'string') {
            message = `${message}: ${data.details}`;
          }
        }
        
        console.error("API Error Response:", data);
        throw new Error(message);
      }

      const result = await response.json();

      // Mark order as completed BEFORE clearing cart to prevent empty-cart redirect
      setIsOrderCompleted(true);

      // Clear cart on success
      clearCart();

      // Show success message
      toast.success("Order placed successfully!", {
        description: "You will receive a confirmation email shortly.",
      });

      // Redirect to success page with order ID and order number
      const orderId = result.order?.id || result.id;
      const orderNumber = result.order?.orderNumber;
      const successUrl = orderNumber 
        ? `/store/${storeSlug}/checkout/success?orderId=${orderId}&orderNumber=${encodeURIComponent(orderNumber)}`
        : `/store/${storeSlug}/checkout/success?orderId=${orderId}`;
      router.push(successUrl);
    } catch (error) {
      console.error("Checkout error:", error);
      toast.error("Checkout failed", {
        description: error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Don't render if cart is empty (will redirect) - unless order was just completed
  if (items.length === 0 && !isOrderCompleted) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link
            href={`/store/${storeSlug}/cart`}
            className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Cart
          </Link>
          <h1 className="text-3xl sm:text-4xl font-bold">Checkout</h1>
          <p className="text-muted-foreground mt-2">
            Complete your order in a few simple steps
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Checkout Form */}
            <div className="lg:col-span-2 space-y-6">
              {/* Contact Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground text-sm font-bold">
                      1
                    </span>
                    Contact Information
                  </CardTitle>
                  <CardDescription>
                    We&apos;ll use this to send you order updates
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="email">Email *</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="john@example.com"
                      {...register("email")}
                      className={errors.email ? "border-destructive" : ""}
                    />
                    {errors.email && (
                      <p className="text-sm text-destructive mt-1">
                        {errors.email.message}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="firstName">First Name *</Label>
                      <Input
                        id="firstName"
                        placeholder="John"
                        {...register("firstName")}
                        className={errors.firstName ? "border-destructive" : ""}
                      />
                      {errors.firstName && (
                        <p className="text-sm text-destructive mt-1">
                          {errors.firstName.message}
                        </p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="lastName">Last Name *</Label>
                      <Input
                        id="lastName"
                        placeholder="Doe"
                        {...register("lastName")}
                        className={errors.lastName ? "border-destructive" : ""}
                      />
                      {errors.lastName && (
                        <p className="text-sm text-destructive mt-1">
                          {errors.lastName.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="phone">Phone *</Label>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="+1 (555) 000-0000"
                      {...register("phone")}
                      className={errors.phone ? "border-destructive" : ""}
                    />
                    {errors.phone && (
                      <p className="text-sm text-destructive mt-1">
                        {errors.phone.message}
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Delivery Location - Required for courier pricing */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground text-sm font-bold">
                      2
                    </span>
                    Delivery Location
                  </CardTitle>
                  <CardDescription>
                    Select your delivery area for shipping charges
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <RadioGroup
                    value={selectedDeliveryLocation}
                    onValueChange={(value) => setValue("deliveryLocation", value as "inside_dhaka" | "outside_dhaka")}
                    className="space-y-3"
                  >
                    <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 transition-colors cursor-pointer ${
                      selectedDeliveryLocation === "inside_dhaka" ? "border-primary bg-primary/5" : "border-muted"
                    }`}>
                      <RadioGroupItem value="inside_dhaka" id="inside_dhaka" />
                      <Label htmlFor="inside_dhaka" className="flex-1 cursor-pointer">
                        <div className="flex items-center gap-3">
                          <MapPin className="h-5 w-5 text-primary" />
                          <div>
                            <p className="font-medium">Inside Dhaka</p>
                            <p className="text-sm text-muted-foreground">
                              Delivery within Dhaka city
                              {hasCourierPricing && items.length > 0 && (
                                <span className="ml-2 text-primary font-medium">
                                  (Courier: ৳{Math.max(...items.map(item => item.courierPriceInsideDhaka ?? 0)).toFixed(2)})
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                      </Label>
                    </div>

                    <div className={`flex items-center space-x-3 p-4 rounded-lg border-2 transition-colors cursor-pointer ${
                      selectedDeliveryLocation === "outside_dhaka" ? "border-primary bg-primary/5" : "border-muted"
                    }`}>
                      <RadioGroupItem value="outside_dhaka" id="outside_dhaka" />
                      <Label htmlFor="outside_dhaka" className="flex-1 cursor-pointer">
                        <div className="flex items-center gap-3">
                          <Truck className="h-5 w-5 text-primary" />
                          <div>
                            <p className="font-medium">Outside Dhaka</p>
                            <p className="text-sm text-muted-foreground">
                              Delivery outside Dhaka city
                              {hasCourierPricing && items.length > 0 && (
                                <span className="ml-2 text-primary font-medium">
                                  (Courier: ৳{Math.max(...items.map(item => item.courierPriceOutsideDhaka ?? 0)).toFixed(2)})
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                      </Label>
                    </div>
                  </RadioGroup>

                  {errors.deliveryLocation && (
                    <p className="text-sm text-destructive">
                      {errors.deliveryLocation.message}
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Shipping Address */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground text-sm font-bold">
                      3
                    </span>
                    Shipping Address
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="shippingAddress">Address *</Label>
                    <Input
                      id="shippingAddress"
                      placeholder="123 Main St, Apt 4B"
                      {...register("shippingAddress")}
                      className={errors.shippingAddress ? "border-destructive" : ""}
                    />
                    {errors.shippingAddress && (
                      <p className="text-sm text-destructive mt-1">
                        {errors.shippingAddress.message}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="shippingCity">City *</Label>
                      <Input
                        id="shippingCity"
                        placeholder="New York"
                        {...register("shippingCity")}
                        className={errors.shippingCity ? "border-destructive" : ""}
                      />
                      {errors.shippingCity && (
                        <p className="text-sm text-destructive mt-1">
                          {errors.shippingCity.message}
                        </p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="shippingState">State/Province *</Label>
                      <Input
                        id="shippingState"
                        placeholder="NY"
                        {...register("shippingState")}
                        className={errors.shippingState ? "border-destructive" : ""}
                      />
                      {errors.shippingState && (
                        <p className="text-sm text-destructive mt-1">
                          {errors.shippingState.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="shippingPostalCode">Postal Code *</Label>
                      <Input
                        id="shippingPostalCode"
                        placeholder="10001"
                        {...register("shippingPostalCode")}
                        className={
                          errors.shippingPostalCode ? "border-destructive" : ""
                        }
                      />
                      {errors.shippingPostalCode && (
                        <p className="text-sm text-destructive mt-1">
                          {errors.shippingPostalCode.message}
                        </p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="shippingCountry">Country *</Label>
                      <Input
                        id="shippingCountry"
                        placeholder="United States"
                        {...register("shippingCountry")}
                        className={errors.shippingCountry ? "border-destructive" : ""}
                      />
                      {errors.shippingCountry && (
                        <p className="text-sm text-destructive mt-1">
                          {errors.shippingCountry.message}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Pathao Delivery Location (for Bangladesh orders) */}
                  {storeData && (
                    <div className="mt-6">
                      <PathaoAddressSelector
                        organizationId={storeData.organizationId}
                        value={pathaoAddress}
                        onChange={setPathaoAddress}
                        required={false}
                      />
                      <p className="text-xs text-muted-foreground mt-2">
                        Select your Pathao delivery location for accurate shipping via Pathao courier service.
                        This is optional but recommended for Bangladesh deliveries.
                      </p>
                    </div>
                  )}

                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="billingSameAsShipping"
                      className="rounded border-gray-300"
                      {...register("billingSameAsShipping")}
                    />
                    <Label htmlFor="billingSameAsShipping" className="text-sm font-normal cursor-pointer">
                      Billing address same as shipping
                    </Label>
                  </div>
                </CardContent>
              </Card>

              {/* Billing Address (Conditional) */}
              {!billingSameAsShipping && (
                <Card>
                  <CardHeader>
                    <CardTitle>Billing Address</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label htmlFor="billingAddress">Address *</Label>
                      <Input
                        id="billingAddress"
                        placeholder="123 Main St, Apt 4B"
                        {...register("billingAddress")}
                        className={errors.billingAddress ? "border-destructive" : ""}
                      />
                      {errors.billingAddress && (
                        <p className="text-sm text-destructive mt-1">
                          {errors.billingAddress.message}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="billingCity">City *</Label>
                        <Input
                          id="billingCity"
                          placeholder="New York"
                          {...register("billingCity")}
                          className={errors.billingCity ? "border-destructive" : ""}
                        />
                        {errors.billingCity && (
                          <p className="text-sm text-destructive mt-1">
                            {errors.billingCity.message}
                          </p>
                        )}
                      </div>
                      <div>
                        <Label htmlFor="billingState">State/Province *</Label>
                        <Input
                          id="billingState"
                          placeholder="NY"
                          {...register("billingState")}
                          className={errors.billingState ? "border-destructive" : ""}
                        />
                        {errors.billingState && (
                          <p className="text-sm text-destructive mt-1">
                            {errors.billingState.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="billingPostalCode">Postal Code *</Label>
                        <Input
                          id="billingPostalCode"
                          placeholder="10001"
                          {...register("billingPostalCode")}
                          className={
                            errors.billingPostalCode ? "border-destructive" : ""
                          }
                        />
                        {errors.billingPostalCode && (
                          <p className="text-sm text-destructive mt-1">
                            {errors.billingPostalCode.message}
                          </p>
                        )}
                      </div>
                      <div>
                        <Label htmlFor="billingCountry">Country *</Label>
                        <Input
                          id="billingCountry"
                          placeholder="United States"
                          {...register("billingCountry")}
                          className={errors.billingCountry ? "border-destructive" : ""}
                        />
                        {errors.billingCountry && (
                          <p className="text-sm text-destructive mt-1">
                            {errors.billingCountry.message}
                          </p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Payment Method Selection */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground text-sm font-bold">
                      4
                    </span>
                    Payment Method
                  </CardTitle>
                  <CardDescription>
                    Select how you&apos;d like to pay
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <RadioGroup
                    value={selectedPaymentMethod}
                    onValueChange={(value) => setValue("paymentMethod", value as CheckoutFormData["paymentMethod"])}
                    className="space-y-3"
                  >
                    {PAYMENT_METHODS.map((method) => {
                      const Icon = method.icon;
                      const isDisabled = !method.available;
                      
                      return (
                        <div
                          key={method.id}
                          className={`flex items-center space-x-3 p-4 border rounded-lg transition-colors ${
                            isDisabled 
                              ? "opacity-50 cursor-not-allowed bg-muted" 
                              : selectedPaymentMethod === method.id
                                ? "border-primary bg-primary/5"
                                : "hover:border-primary/50"
                          }`}
                        >
                          <RadioGroupItem
                            value={method.id}
                            id={method.id}
                            disabled={isDisabled}
                          />
                          <Label
                            htmlFor={method.id}
                            className={`flex-1 cursor-pointer ${isDisabled ? "cursor-not-allowed" : ""}`}
                          >
                            <div className="flex items-center gap-3">
                              <Icon className="h-5 w-5 text-muted-foreground" />
                              <div>
                                <p className="font-medium">
                                  {method.label}
                                  {method.placeholder && (
                                    <span className="ml-2 text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">
                                      Coming Soon
                                    </span>
                                  )}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  {method.description}
                                </p>
                              </div>
                            </div>
                          </Label>
                        </div>
                      );
                    })}
                  </RadioGroup>
                  
                  {/* COD Notice */}
                  {selectedPaymentMethod === "CASH_ON_DELIVERY" && (
                    <div className="mt-4 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                      <p className="text-sm text-amber-800 dark:text-amber-200">
                        <strong>Note:</strong> Payment will be collected upon delivery. 
                        Please keep exact change ready for the delivery agent.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <Card className="sticky top-24">
                <CardHeader>
                  <CardTitle>Order Summary</CardTitle>
                  <CardDescription>
                    {items.length} {items.length === 1 ? "item" : "items"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Order Items */}
                  <div className="space-y-3 max-h-64 overflow-y-auto">
                    {items.map((item) => (
                      <div key={item.key} className="flex justify-between text-sm">
                        <div className="flex-1">
                          <p className="font-medium line-clamp-1">{item.productName}</p>
                          <p className="text-muted-foreground text-xs">
                            Qty: {item.quantity} × ৳{item.price.toFixed(2)}
                          </p>
                        </div>
                        <span className="font-medium">
                          ৳{(item.price * item.quantity).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <Separator />

                  {/* Coupon Code Section */}
                  <div className="space-y-3">
                    <Label htmlFor="couponCode">Have a coupon code?</Label>
                    {appliedCoupon ? (
                      <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                        <div className="flex-1">
                          <p className="text-sm font-medium text-green-800 dark:text-green-200">
                            {appliedCoupon.code}
                          </p>
                          <p className="text-xs text-green-600 dark:text-green-300">
                            {appliedCoupon.name}
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={handleRemoveCoupon}
                          className="text-green-800 dark:text-green-200 hover:bg-green-100 dark:hover:bg-green-900/40"
                        >
                          Remove
                        </Button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <Input
                          id="couponCode"
                          value={couponCode}
                          onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                          placeholder="SAVE20"
                          className="font-mono uppercase"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleApplyCoupon();
                            }
                          }}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleApplyCoupon}
                          disabled={isCouponValidating || !couponCode.trim()}
                        >
                          {isCouponValidating ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Applying...
                            </>
                          ) : (
                            'Apply'
                          )}
                        </Button>
                      </div>
                    )}
                  </div>

                  <Separator />

                  {/* Price Breakdown */}
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span className="font-medium">৳{subtotal.toFixed(2)}</span>
                    </div>
                    {/* Courier/Delivery Charge */}
                    {hasCourierPricing && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          Courier ({selectedDeliveryLocation === "inside_dhaka" ? "Inside Dhaka" : selectedDeliveryLocation === "outside_dhaka" ? "Outside Dhaka" : "Select location"})
                        </span>
                        <span className="font-medium">
                          {!selectedDeliveryLocation ? (
                            <span className="text-amber-600">Select location</span>
                          ) : courierTotal === 0 ? (
                            <span className="text-green-600">FREE</span>
                          ) : (
                            `৳${courierTotal.toFixed(2)}`
                          )}
                        </span>
                      </div>
                    )}
                    {/* Discount from Coupon */}
                    {appliedCoupon && (
                      <div className="flex justify-between text-green-600 dark:text-green-400">
                        <span className="font-medium">Discount ({appliedCoupon.code})</span>
                        <span className="font-medium">-৳{appliedCoupon.discount.toFixed(2)}</span>
                      </div>
                    )}
                  </div>

                  <Separator />

                  {/* Total */}
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total</span>
                    <span>৳{total.toFixed(2)}</span>
                  </div>

                  {/* Submit Button */}
                  <Button
                    type="submit"
                    size="lg"
                    className="w-full"
                    disabled={isProcessing}
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <CreditCard className="mr-2 h-5 w-5" />
                        Complete Order
                      </>
                    )}
                  </Button>

                  {/* Security Badge */}
                  <div className="pt-4 text-center">
                    <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                      <Check className="h-4 w-4 text-green-600" />
                      <span>Secure Checkout</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Your information is encrypted and secure
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
