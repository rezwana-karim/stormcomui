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
import { ArrowLeft, Check, CreditCard, Loader2, Banknote, Smartphone, Building2 } from "lucide-react";
import Link from "next/link";
import { useCart } from "@/lib/stores/cart-store";
import { useStoreUrl } from "@/components/storefront/store-url-provider";
import { toast } from "sonner";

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
    label: "Credit/Debit Card (SSLCommerz)",
    description: "Visa, Mastercard, Amex, bKash, Nagad",
    icon: CreditCard,
    available: true, // SSLCommerz enabled
    placeholder: false,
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
  
  // Shipping Address
  shippingAddress: z.string().min(5, "Address is required"),
  shippingCity: z.string().min(1, "City is required"),
  shippingState: z.string().min(1, "State/Province is required"),
  shippingPostalCode: z.string().min(3, "Postal code is required"),
  shippingCountry: z.string().min(2, "Country is required"),
  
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
  const { storeUrl, storeApiUrl } = useStoreUrl();
  
  // Use Zustand selectors for proper reactive subscriptions
  // (destructuring pattern doesn't create reactive subscriptions in Next.js)
  const items = useCart((state) => state.items);
  const setStoreSlug = useCart((state) => state.setStoreSlug);
  const clearCart = useCart((state) => state.clearCart);
  const removeItem = useCart((state) => state.removeItem);
  const getSubtotal = useCart((state) => state.getSubtotal);
  const getCourierTotal = useCart((state) => state.getCourierTotal);
  const deliveryLocation = useCart((state) => state.deliveryLocation);
  const setDeliveryLocation = useCart((state) => state.setDeliveryLocation);
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [isValidating, setIsValidating] = useState(true);

  // Initialize store slug
  useEffect(() => {
    setStoreSlug(storeSlug);
  }, [storeSlug, setStoreSlug]);

  // Validate cart items against database on mount
  useEffect(() => {
    const validateCart = async () => {
      if (items.length === 0) {
        setIsValidating(false);
        return;
      }

      try {
        const response = await fetch(storeApiUrl("/cart/validate"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: items.map((item) => ({
              productId: item.productId,
              variantId: item.variantId || null,
              quantity: item.quantity,
            })),
          }),
        });

        if (response.ok) {
          const { invalidItems } = await response.json();
          
          if (invalidItems && invalidItems.length > 0) {
            // Remove invalid items from cart
            for (const invalid of invalidItems) {
              const key = invalid.variantId
                ? `variant_${invalid.variantId}`
                : `product_${invalid.productId}`;
              removeItem(key);
            }
            
            toast.warning("Some items were removed from your cart", {
              description: `${invalidItems.length} item(s) are no longer available and have been removed.`,
            });
          }
        }
      } catch (error) {
        console.error("Cart validation failed:", error);
      } finally {
        setIsValidating(false);
      }
    };

    validateCart();
  }, [storeSlug, storeApiUrl, items, removeItem]);

  // Redirect if cart is empty
  useEffect(() => {
    if (!isValidating && items.length === 0) {
      router.push(storeUrl("/cart"));
    }
  }, [items.length, router, storeUrl, isValidating]);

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
    },
  });

  const billingSameAsShipping = watch("billingSameAsShipping");
  const selectedPaymentMethod = watch("paymentMethod");

  // Calculate totals from cart store
  const subtotal = getSubtotal();
  const tax = 0; // Bangladesh: Most items have 0% VAT
  const shipping = getCourierTotal();
  const total = subtotal + tax + shipping;

  // Set default delivery location on mount if not set
  useEffect(() => {
    if (!deliveryLocation && items.length > 0) {
      setDeliveryLocation('inside_dhaka');
    }
  }, [deliveryLocation, items.length, setDeliveryLocation]);

  const onSubmit = async (data: CheckoutFormData) => {
    setIsProcessing(true);

    try {
      // Create order via API
      const response = await fetch(storeApiUrl("/orders"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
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
          })),
          subtotal,
          taxAmount: tax,
          shippingAmount: shipping,
          totalAmount: total,
          paymentMethod: data.paymentMethod,
          discountCode: data.discountCode,
        }),
      });

      if (!response.ok) {
        let errorData: Record<string, unknown> | null = null;
        try {
          errorData = await response.json();
        } catch (parseError) {
          console.error("Failed to parse order error response", parseError);
        }

        console.error("Order creation failed", response.status, JSON.stringify(errorData, null, 2));

        // Extract error message - handle both string and array details
        let message = "Failed to create order";
        if (typeof errorData?.message === "string") {
          message = errorData.message;
        } else if (typeof errorData?.error === "string") {
          message = errorData.error;
          // Append details if available
          if (Array.isArray(errorData?.details) && errorData.details.length > 0) {
            message += ": " + errorData.details.slice(0, 3).join("; ");
            if (errorData.details.length > 3) {
              message += ` (and ${errorData.details.length - 3} more)`;
            }
          } else if (typeof errorData?.details === "string") {
            message += ": " + errorData.details;
          }
        } else if (typeof errorData?.details === "string") {
          message = errorData.details;
        } else if (Array.isArray(errorData?.details) && errorData.details.length > 0) {
          message = errorData.details.slice(0, 3).join("; ");
        }

        throw new Error(message);
      }

      const result = await response.json();
      
      // Debug logging
      console.log("🔍 Order creation response:", result);
      console.log("🔍 Payment method:", data.paymentMethod);
      console.log("🔍 Has paymentUrl?", !!result.paymentUrl);
      console.log("🔍 PaymentUrl value:", result.paymentUrl);
      console.log("🔍 Has paymentError?", !!result.paymentError);
      if (result.paymentError) {
        console.error("❌ Payment error:", result.paymentError);
      }

      // Handle SSLCommerz payment redirect
      if (data.paymentMethod === "CREDIT_CARD" && result.paymentUrl) {
        console.log("✅ Redirecting to SSLCommerz:", result.paymentUrl);
        // Redirect to SSLCommerz payment gateway
        window.location.href = result.paymentUrl;
        return;
      }
      
      // If CREDIT_CARD but no paymentUrl, show error
      if (data.paymentMethod === "CREDIT_CARD" && !result.paymentUrl) {
        console.error("❌ No paymentUrl received for CREDIT_CARD payment");
        throw new Error(result.paymentError || "Payment gateway initialization failed. Please try again.");
      }

      // Clear cart on success (for COD)
      clearCart();

      // Show success message
      toast.success("Order placed successfully!", {
        description: "You will receive a confirmation email shortly.",
      });

      // Redirect to store-specific success page
      console.log('🔍 Redirecting to success page for orderId:', result.order.id);
      console.log('🔍 Store slug:', storeSlug);
      const successPath = `/store/${storeSlug}/checkout/success?orderId=${result.order.id}`;
      console.log('🔍 Success path:', successPath);
      router.push(successPath);
    } catch (error) {
      console.error("Checkout error:", error);
      toast.error("Checkout failed", {
        description: error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Show loading state while validating cart
  if (isValidating) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Validating cart...</p>
        </div>
      </div>
    );
  }

  // Don't render if cart is empty (will redirect)
  if (items.length === 0) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link
            href={storeUrl("/cart")}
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

              {/* Delivery Location */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground text-sm font-bold">
                      2
                    </span>
                    Delivery Location
                  </CardTitle>
                  <CardDescription>
                    Select your delivery area to calculate shipping charges
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <RadioGroup
                    value={deliveryLocation || 'inside_dhaka'}
                    onValueChange={(value) => setDeliveryLocation(value as 'inside_dhaka' | 'outside_dhaka')}
                    className="space-y-3"
                  >
                    <div className="flex items-center space-x-3 p-4 border rounded-lg transition-colors hover:border-primary/50">
                      <RadioGroupItem value="inside_dhaka" id="inside_dhaka" />
                      <Label htmlFor="inside_dhaka" className="flex-1 cursor-pointer">
                        <div>
                          <p className="font-medium">Inside Dhaka</p>
                          <p className="text-sm text-muted-foreground">Delivery within Dhaka city</p>
                        </div>
                      </Label>
                    </div>
                    <div className="flex items-center space-x-3 p-4 border rounded-lg transition-colors hover:border-primary/50">
                      <RadioGroupItem value="outside_dhaka" id="outside_dhaka" />
                      <Label htmlFor="outside_dhaka" className="flex-1 cursor-pointer">
                        <div>
                          <p className="font-medium">Outside Dhaka</p>
                          <p className="text-sm text-muted-foreground">Delivery outside Dhaka city</p>
                        </div>
                      </Label>
                    </div>
                  </RadioGroup>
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
                            Qty: {item.quantity} × ${item.price.toFixed(2)}
                          </p>
                        </div>
                        <span className="font-medium">
                          ${(item.price * item.quantity).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <Separator />

                  {/* Price Breakdown */}
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span className="font-medium">${subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Shipping</span>
                      <span className="font-medium">
                        {shipping === 0 ? (
                          <span className="text-green-600">FREE</span>
                        ) : (
                          `$${shipping.toFixed(2)}`
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Tax (estimated)</span>
                      <span className="font-medium">${tax.toFixed(2)}</span>
                    </div>
                  </div>

                  <Separator />

                  {/* Total */}
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total</span>
                    <span>${total.toFixed(2)}</span>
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
