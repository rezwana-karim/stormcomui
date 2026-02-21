"use client";

/**
 * Newsletter Section Component
 * 
 * Modern email signup section with animated elements.
 * Supports custom styling and success states.
 */

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { NewsletterSection as NewsletterConfig } from "@/lib/storefront/types";
import { Mail, CheckCircle2, Loader2, Sparkles } from "lucide-react";

interface NewsletterSectionProps {
  config: NewsletterConfig;
  storeSlug: string;
}

export function NewsletterSection({ config, storeSlug }: NewsletterSectionProps) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState("");

  if (!config.enabled) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email || !email.includes("@")) {
      setError("Please enter a valid email address");
      return;
    }

    setStatus("loading");
    setError("");

    try {
      const res = await fetch(`/api/storefront/${storeSlug}/newsletter`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source: "storefront_footer" }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error ?? "Subscription failed");
      }

      setStatus("success");
      setEmail("");
    } catch (err) {
      setStatus("error");
      setError(
        err instanceof Error ? err.message : "Something went wrong. Please try again.",
      );
    }
  };

  return (
    <section 
      data-section-id="newsletter"
      className={cn(
        "py-16 lg:py-24",
        config.backgroundColor ? "" : "bg-linear-to-br from-primary/5 via-primary/10 to-secondary/5"
      )}
      style={config.backgroundColor ? { backgroundColor: config.backgroundColor } : undefined}
    >
      <div className="container mx-auto px-4">
        <div className="max-w-2xl mx-auto text-center space-y-6">
          {/* Icon */}
          {config.showIcon && (
            <div className="flex justify-center">
              <div className="relative">
                <div className="absolute inset-0 bg-primary/20 rounded-full blur-xl animate-pulse" />
                <div className="relative bg-primary/10 p-4 rounded-full">
                  <Mail className="h-8 w-8 text-primary" />
                </div>
              </div>
            </div>
          )}

          {/* Title */}
          <div className="space-y-2">
            <h2 className="text-3xl lg:text-4xl font-bold tracking-tight">
              {config.title}
            </h2>
            {config.subtitle && (
              <p className="text-lg text-muted-foreground max-w-md mx-auto">
                {config.subtitle}
              </p>
            )}
          </div>

          {/* Form */}
          {status === "success" ? (
            <div className="flex items-center justify-center gap-2 text-green-600 bg-green-50 p-4 rounded-lg animate-in fade-in-0 zoom-in-95">
              <CheckCircle2 className="h-5 w-5" />
              <span className="font-medium">{config.successMessage}</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
                <div className="flex-1 relative">
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={config.placeholder}
                    className="h-12 pr-4 pl-4 text-base"
                    disabled={status === "loading"}
                    aria-label="Email address"
                  />
                </div>
                <Button 
                  type="submit" 
                  size="lg"
                  disabled={status === "loading"}
                  className="h-12 px-8 font-semibold group"
                >
                  {status === "loading" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 mr-2 group-hover:animate-pulse" />
                      {config.buttonText}
                    </>
                  )}
                </Button>
              </div>
              {error && (
                <p className="text-sm text-destructive animate-in fade-in-0 slide-in-from-top-1">
                  {error}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                We respect your privacy. Unsubscribe at any time.
              </p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
