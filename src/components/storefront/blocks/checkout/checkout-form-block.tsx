"use client";
/**
 * Checkout Form Block
 *
 * Ported from tailwind-css-prebuild-ui-themes ecommerce/checkout-forms.
 *
 * A single component that renders:
 *  – Contact information
 *  – Shipping address
 *  – Payment method (credit card form placeholder)
 *  – Order summary sidebar
 *
 * All colours use CSS theme variables.
 * Uses shadcn Input, Label, RadioGroup, Select for form controls.
 */

import { useState } from "react";
import { CreditCard, Truck, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import type { CartItem } from "../types";

// ─── Types ─────────────────────────────────────────────────────────────

export interface ShippingOption {
  id: string;
  label: string;
  description: string;
  price: string;
  estimatedDays: string;
}

export interface PaymentMethod {
  id: string;
  label: string;
  icon?: React.ReactNode;
}

export interface CheckoutFormValues {
  email: string;
  firstName: string;
  lastName: string;
  company: string;
  address: string;
  apartment: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  phone: string;
  shippingOption: string;
  paymentMethod: string;
  cardNumber: string;
  cardExpiry: string;
  cardCvc: string;
  sameAsShipping: boolean;
}

export interface CheckoutFormBlockProps {
  cartItems: CartItem[];
  subtotal: string;
  shippingOptions?: ShippingOption[];
  paymentMethods?: PaymentMethod[];
  onSubmit?: (values: CheckoutFormValues) => void | Promise<void>;
  /** Pre-fill form */
  defaultValues?: Partial<CheckoutFormValues>;
  isSubmitting?: boolean;
  /** Show compact single-column layout (for checkout page) */
  variant?: "standard" | "two-column";
}

// ─── Order summary sidebar ─────────────────────────────────────────────

function OrderSummary({
  items,
  subtotal,
  shippingCost,
}: {
  items: CartItem[];
  subtotal: string;
  shippingCost?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-muted/30 p-6 lg:sticky lg:top-4">
      <h2 className="text-base font-semibold text-foreground mb-4">Order summary</h2>
      <ul role="list" className="divide-y divide-border">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-4 py-4">
            <div className="relative size-16 rounded-lg overflow-hidden bg-muted shrink-0 border border-border">
              <img
                src={item.imageSrc}
                alt={item.imageAlt}
                className="absolute inset-0 size-full object-cover"
              />
              <span className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-foreground text-background text-xs font-bold shadow">
                {item.quantity}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{item.name}</p>
              {(item.color || item.size) && (
                <p className="text-xs text-muted-foreground">
                  {[item.color, item.size].filter(Boolean).join(" / ")}
                </p>
              )}
            </div>
            <p className="text-sm font-medium text-foreground shrink-0">{item.price}</p>
          </li>
        ))}
      </ul>
      <Separator className="my-4" />
      <div className="space-y-2 text-sm">
        <div className="flex justify-between text-muted-foreground">
          <span>Subtotal</span>
          <span className="text-foreground font-medium">{subtotal}</span>
        </div>
        <div className="flex justify-between text-muted-foreground">
          <span>Shipping</span>
          <span className="text-foreground font-medium">{shippingCost ?? "—"}</span>
        </div>
      </div>
      <Separator className="my-4" />
      <div className="flex justify-between font-semibold">
        <span className="text-foreground">Total</span>
        <span className="text-foreground">{subtotal}</span>
      </div>
    </div>
  );
}

// ─── Form field wrapper ────────────────────────────────────────────────

function Field({
  id,
  label,
  children,
  className,
}: {
  id: string;
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </Label>
      {children}
    </div>
  );
}

// ─── Step indicator ────────────────────────────────────────────────────

const STEPS = ["Contact", "Shipping", "Payment"] as const;

function StepIndicator({ active }: { active: number }) {
  return (
    <nav aria-label="Checkout steps" className="flex items-center gap-0 mb-8">
      {STEPS.map((step, idx) => {
        const done = idx < active;
        const current = idx === active;
        return (
          <div key={step} className="flex items-center">
            <div
              className={cn(
                "flex size-7 items-center justify-center rounded-full text-xs font-bold transition-colors",
                done && "bg-green-500 text-white",
                current && "bg-primary text-primary-foreground",
                !done && !current && "bg-muted text-muted-foreground",
              )}
              aria-current={current ? "step" : undefined}
            >
              {done ? <CheckCircle2 className="size-4" /> : idx + 1}
            </div>
            <span
              className={cn(
                "ml-2 text-sm font-medium",
                current ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {step}
            </span>
            {idx < STEPS.length - 1 && (
              <div className={cn("mx-4 h-px w-12 sm:w-20", done ? "bg-green-500" : "bg-border")} />
            )}
          </div>
        );
      })}
    </nav>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// CheckoutFormBlock
// ═══════════════════════════════════════════════════════════════════════

const DEFAULT_SHIPPING: ShippingOption[] = [
  {
    id: "standard",
    label: "Standard shipping",
    description: "USPS Ground Advantage",
    price: "Free",
    estimatedDays: "4–10 business days",
  },
  {
    id: "express",
    label: "Express shipping",
    description: "USPS Priority Mail",
    price: "$8.00",
    estimatedDays: "2–5 business days",
  },
];

const DEFAULT_PAYMENT: PaymentMethod[] = [
  { id: "card", label: "Credit / Debit card", icon: <CreditCard className="size-4" aria-hidden="true" /> },
  { id: "cod",  label: "Cash on delivery",    icon: <Truck        className="size-4" aria-hidden="true" /> },
];

/**
 * CheckoutFormBlock
 *
 * Multi-step checkout form with order summary sidebar.
 *
 * @example
 * <CheckoutFormBlock
 *   cartItems={items}
 *   subtotal="$120.00"
 *   onSubmit={(values) => placeOrder(values)}
 * />
 */
export function CheckoutFormBlock({
  cartItems,
  subtotal,
  shippingOptions = DEFAULT_SHIPPING,
  paymentMethods = DEFAULT_PAYMENT,
  onSubmit,
  defaultValues,
  isSubmitting = false,
  variant = "two-column",
}: CheckoutFormBlockProps) {
  const [step, setStep] = useState(0);
  const [sameAsShipping, setSameAsShipping] = useState(true);
  const [selectedShipping, setSelectedShipping] = useState(
    shippingOptions[0]?.id ?? "standard",
  );
  const [selectedPayment, setSelectedPayment] = useState(
    paymentMethods[0]?.id ?? "card",
  );
  const [submitted, setSubmitted] = useState(false);

  const shippingCost = shippingOptions.find((s) => s.id === selectedShipping)?.price;

  const handleContinue = () => setStep((s) => Math.min(s + 1, 2));
  const handleBack = () => setStep((s) => Math.max(s - 1, 0));

  const handleFinalSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const values: CheckoutFormValues = {
      email:          String(data.get("email") ?? ""),
      firstName:      String(data.get("firstName") ?? ""),
      lastName:       String(data.get("lastName") ?? ""),
      company:        String(data.get("company") ?? ""),
      address:        String(data.get("address") ?? ""),
      apartment:      String(data.get("apartment") ?? ""),
      city:           String(data.get("city") ?? ""),
      state:          String(data.get("state") ?? ""),
      zip:            String(data.get("zip") ?? ""),
      country:        String(data.get("country") ?? ""),
      phone:          String(data.get("phone") ?? ""),
      cardNumber:     String(data.get("cardNumber") ?? ""),
      cardExpiry:     String(data.get("cardExpiry") ?? ""),
      cardCvc:        String(data.get("cardCvc") ?? ""),
      shippingOption:  selectedShipping,
      paymentMethod:   selectedPayment,
      sameAsShipping,
    };
    await onSubmit?.(values);
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
        <CheckCircle2 className="size-16 text-green-500" />
        <h2 className="text-2xl font-bold text-foreground">Order Placed!</h2>
        <p className="text-muted-foreground">Thank you for your purchase. You'll receive a confirmation email shortly.</p>
      </div>
    );
  }

  const isLastStep = step === 2;

  const formContent = (
    <form onSubmit={isLastStep ? handleFinalSubmit : (e) => { e.preventDefault(); handleContinue(); }}>
      <StepIndicator active={step} />

      {/* ── Step 0: Contact ───────────────────────────────────────── */}
      {step === 0 && (
        <div className="space-y-6">
          <h2 className="text-lg font-semibold text-foreground">Contact information</h2>
          <Field id="email" label="Email address">
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              defaultValue={defaultValues?.email}
              placeholder="you@example.com"
            />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field id="firstName" label="First name">
              <Input id="firstName" name="firstName" type="text" autoComplete="given-name" required defaultValue={defaultValues?.firstName} />
            </Field>
            <Field id="lastName" label="Last name">
              <Input id="lastName" name="lastName" type="text" autoComplete="family-name" required defaultValue={defaultValues?.lastName} />
            </Field>
          </div>
          <Field id="phone" label="Phone (optional)">
            <Input id="phone" name="phone" type="tel" autoComplete="tel" defaultValue={defaultValues?.phone} />
          </Field>
          <div className="flex justify-end">
            <Button type="submit" size="lg">Continue to Shipping</Button>
          </div>
        </div>
      )}

      {/* ── Step 1: Shipping ──────────────────────────────────────── */}
      {step === 1 && (
        <div className="space-y-6">
          <h2 className="text-lg font-semibold text-foreground">Shipping address</h2>
          <Field id="address" label="Street address">
            <Input id="address" name="address" type="text" autoComplete="street-address" required defaultValue={defaultValues?.address} />
          </Field>
          <Field id="apartment" label="Apartment, suite, etc. (optional)">
            <Input id="apartment" name="apartment" type="text" defaultValue={defaultValues?.apartment} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field id="city" label="City">
              <Input id="city" name="city" type="text" autoComplete="address-level2" required defaultValue={defaultValues?.city} />
            </Field>
            <Field id="zip" label="ZIP / Postal code">
              <Input id="zip" name="zip" type="text" autoComplete="postal-code" required defaultValue={defaultValues?.zip} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field id="state" label="State / Province">
              <Input id="state" name="state" type="text" autoComplete="address-level1" required defaultValue={defaultValues?.state} />
            </Field>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="country" className="text-sm font-medium text-foreground">Country</Label>
              <Select name="country" defaultValue={defaultValues?.country ?? "BD"}>
                <SelectTrigger id="country">
                  <SelectValue placeholder="Select country" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="BD">Bangladesh</SelectItem>
                  <SelectItem value="US">United States</SelectItem>
                  <SelectItem value="GB">United Kingdom</SelectItem>
                  <SelectItem value="CA">Canada</SelectItem>
                  <SelectItem value="AU">Australia</SelectItem>
                  <SelectItem value="IN">India</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Shipping options */}
          <fieldset>
            <legend className="text-sm font-medium text-foreground mb-3">Shipping method</legend>
            <RadioGroup value={selectedShipping} onValueChange={setSelectedShipping} className="space-y-3">
              {shippingOptions.map((opt) => (
                <label
                  key={opt.id}
                  htmlFor={`ship-${opt.id}`}
                  className={cn(
                    "flex cursor-pointer items-center justify-between rounded-lg border p-4 transition-colors",
                    selectedShipping === opt.id ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50",
                  )}
                >
                  <div className="flex items-center gap-3">
                    <RadioGroupItem value={opt.id} id={`ship-${opt.id}`} />
                    <div>
                      <p className="text-sm font-medium text-foreground">{opt.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {opt.description} · {opt.estimatedDays}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-foreground">{opt.price}</p>
                </label>
              ))}
            </RadioGroup>
          </fieldset>

          <div className="flex justify-between">
            <Button type="button" variant="ghost" onClick={handleBack}>Back</Button>
            <Button type="submit" size="lg">Continue to Payment</Button>
          </div>
        </div>
      )}

      {/* ── Step 2: Payment ──────────────────────────────────────── */}
      {step === 2 && (
        <div className="space-y-6">
          <h2 className="text-lg font-semibold text-foreground">Payment</h2>

          <fieldset>
            <legend className="text-sm font-medium text-foreground mb-3">Payment method</legend>
            <RadioGroup value={selectedPayment} onValueChange={setSelectedPayment} className="flex flex-wrap gap-3">
              {paymentMethods.map((pm) => (
                <label
                  key={pm.id}
                  htmlFor={`pay-${pm.id}`}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium transition-colors",
                    selectedPayment === pm.id
                      ? "border-primary bg-primary/5 text-foreground"
                      : "border-border text-muted-foreground hover:bg-muted/50",
                  )}
                >
                  <RadioGroupItem value={pm.id} id={`pay-${pm.id}`} />
                  {pm.icon}
                  {pm.label}
                </label>
              ))}
            </RadioGroup>
          </fieldset>

          {selectedPayment === "card" && (
            <div className="space-y-4 rounded-xl border border-border p-4">
              <Field id="cardNumber" label="Card number">
                <Input
                  id="cardNumber"
                  name="cardNumber"
                  type="text"
                  autoComplete="cc-number"
                  placeholder="1234 5678 9012 3456"
                  required={selectedPayment === "card"}
                  inputMode="numeric"
                />
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field id="cardExpiry" label="Expiry date">
                  <Input
                    id="cardExpiry"
                    name="cardExpiry"
                    type="text"
                    autoComplete="cc-exp"
                    placeholder="MM / YY"
                    required={selectedPayment === "card"}
                  />
                </Field>
                <Field id="cardCvc" label="CVC">
                  <Input
                    id="cardCvc"
                    name="cardCvc"
                    type="text"
                    autoComplete="cc-csc"
                    placeholder="123"
                    required={selectedPayment === "card"}
                  />
                </Field>
              </div>
            </div>
          )}

          {/* Billing address checkbox */}
          <div className="flex items-center gap-2">
            <Checkbox
              id="sameAsShipping"
              checked={sameAsShipping}
              onCheckedChange={(v) => setSameAsShipping(Boolean(v))}
            />
            <Label htmlFor="sameAsShipping" className="text-sm text-foreground cursor-pointer">
              Billing address same as shipping
            </Label>
          </div>

          <div className="flex justify-between">
            <Button type="button" variant="ghost" onClick={handleBack}>Back</Button>
            <Button type="submit" size="lg" disabled={isSubmitting}>
              {isSubmitting ? "Placing order…" : "Place Order"}
            </Button>
          </div>
        </div>
      )}
    </form>
  );

  if (variant === "two-column") {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="lg:grid lg:grid-cols-12 lg:gap-x-12 xl:gap-x-16">
          {/* Form (left) */}
          <div className="lg:col-span-7">{formContent}</div>

          {/* Order summary (right, sticky on desktop) */}
          <div className="mt-10 lg:col-span-5 lg:mt-0">
            <OrderSummary items={cartItems} subtotal={subtotal} shippingCost={shippingCost} />
          </div>
        </div>
      </div>
    );
  }

  // Standard (single column)
  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-6">
      <OrderSummary items={cartItems} subtotal={subtotal} shippingCost={shippingCost} />
      <div className="mt-10">{formContent}</div>
    </div>
  );
}
