// src/components/checkout-button.tsx
// Checkout Button Component for Stripe Payment Integration
// Handles Stripe Checkout session creation and redirect

"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

// ============================================================================
// TYPES
// ============================================================================

interface CheckoutButtonProps {
  orderId: string;
  disabled?: boolean;
  className?: string;
}

// ============================================================================
// CHECKOUT BUTTON COMPONENT
// ============================================================================

export function CheckoutButton({ orderId, disabled = false, className }: CheckoutButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleCheckout = async () => {
    setLoading(true);
    
    try {
      // Create Stripe Checkout session
      const response = await fetch("/api/payments/create-session", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json" 
        },
        body: JSON.stringify({ orderId }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to create checkout session");
      }

      const { sessionUrl } = await response.json();

      if (!sessionUrl) {
        throw new Error("No session URL returned");
      }

      // Redirect to Stripe Checkout
      window.location.href = sessionUrl;
      
      // Fallback timeout in case redirect fails (e.g., popup blocker)
      setTimeout(() => {
        if (document.hasFocus()) {
          toast.error("Redirect failed. Please try again.");
          setLoading(false);
        }
      }, 5000);
    } catch (error) {
      console.error("[CheckoutButton] Error:", error);
      
      const errorMessage = error instanceof Error 
        ? error.message 
        : "Failed to start checkout";
      
      toast.error(errorMessage);
      setLoading(false);
    }
  };

  return (
    <Button 
      onClick={handleCheckout} 
      disabled={loading || disabled} 
      size="lg" 
      className={className}
    >
      {loading ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Redirecting to payment...
        </>
      ) : (
        "Proceed to Payment"
      )}
    </Button>
  );
}
