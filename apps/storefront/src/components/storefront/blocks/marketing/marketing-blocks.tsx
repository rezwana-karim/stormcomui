"use client";
/**
 * Marketing Section Blocks
 *
 * Ported from tailwind-css-prebuild-ui-themes/react/components/marketing.
 * Includes:
 *  – FeaturesBlock   : feature grid / list / offset (with or without image)
 *  – TestimonialsBlock : testimonials grid / carousel / with-image
 *  – CTASectionBlock : CTA sections (centered, split, banner)
 *  – NewsletterBlock : newsletter sign-up (centered, split, inline)
 *  – StatsBlock      : key stat numbers
 *
 * All colours use CSS theme variables.
 */

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import * as LucideIcons from "lucide-react";
import { Star, ArrowRight, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type {
  FeaturesBlockProps,
  TestimonialsBlockProps,
  CTASectionProps,
  NewsletterBlockProps,
  Feature,
  Testimonial,
} from "../types";

// ── Dynamic lucide icon ───────────────────────────────────────────────
function DynamicIcon({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const pascal = name
    .split("-")
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join("");
  const Icon =
    (LucideIcons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[pascal] ??
    CheckCircle;
  return <Icon className={className} aria-hidden="true" />;
}

// ═══════════════════════════════════════════════════════════════════════
// FeaturesBlock
// ═══════════════════════════════════════════════════════════════════════

function FeatureItem({ feature }: { feature: Feature }) {
  return (
    <div className="flex gap-4">
      <div className="shrink-0 flex size-10 items-center justify-center rounded-lg bg-primary/10">
        <DynamicIcon name={feature.icon} className="size-5 text-primary" />
      </div>
      <div>
        <h3 className="text-base font-semibold text-foreground">{feature.name}</h3>
        <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
          {feature.description}
        </p>
      </div>
    </div>
  );
}

/**
 * FeaturesBlock
 *
 * Feature highlight section: grid, list, or offset with image.
 */
export function FeaturesBlock({
  heading,
  subheading,
  features,
  variant = "grid",
  image,
}: FeaturesBlockProps) {
  if (variant === "offset") {
    return (
      <section className="bg-background">
        <div className="mx-auto max-w-7xl px-6 py-24 sm:py-32 lg:grid lg:grid-cols-2 lg:gap-x-16 lg:px-8">
          {/* Left content */}
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              {heading}
            </h2>
            {subheading && (
              <p className="mt-4 text-base text-muted-foreground">{subheading}</p>
            )}
            {image && (
              <div className="mt-10 relative overflow-hidden rounded-2xl aspect-[4/3]">
                <Image
                  src={image.src}
                  alt={image.alt}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
            )}
          </div>

          {/* Right feature list */}
          <div className="mt-16 lg:mt-0">
            <dl className="grid grid-cols-1 gap-10 sm:grid-cols-2">
              {features.map((feature) => (
                <FeatureItem key={feature.name} feature={feature} />
              ))}
            </dl>
          </div>
        </div>
      </section>
    );
  }

  if (variant === "list") {
    return (
      <section className="bg-background">
        <div className="mx-auto max-w-7xl px-6 py-24 sm:py-32 lg:px-8">
          <div className="lg:grid lg:grid-cols-3 lg:gap-8">
            <div>
              <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                {heading}
              </h2>
              {subheading && (
                <p className="mt-4 text-base text-muted-foreground">{subheading}</p>
              )}
            </div>
            <dl className="col-span-2 mt-10 lg:mt-0 space-y-8">
              {features.map((feature) => (
                <div key={feature.name} className="border-t border-border/60 pt-8 first:border-0 first:pt-0">
                  <FeatureItem feature={feature} />
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
    );
  }

  // grid (default)
  return (
    <section className="bg-background">
      <div className="mx-auto max-w-7xl px-6 py-24 sm:py-32 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {heading}
          </h2>
          {subheading && (
            <p className="mt-6 text-base text-muted-foreground leading-7">{subheading}</p>
          )}
        </div>
        <dl className="mx-auto mt-16 grid max-w-2xl grid-cols-1 gap-10 sm:grid-cols-2 lg:mx-0 lg:max-w-none lg:grid-cols-3">
          {features.map((feature) => (
            <FeatureItem key={feature.name} feature={feature} />
          ))}
        </dl>
      </div>
    </section>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// TestimonialsBlock
// ═══════════════════════════════════════════════════════════════════════

function TestimonialCard({ t }: { t: Testimonial }) {
  return (
    <figure className="rounded-2xl bg-card border border-border p-8 shadow-sm flex flex-col gap-6">
      {t.rating !== undefined && (
        <div className="flex gap-0.5" aria-label={`${t.rating} out of 5 stars`}>
          {[1, 2, 3, 4, 5].map((i) => (
            <Star
              key={i}
              className={cn(
                "size-4",
                i <= t.rating! ? "fill-yellow-400 text-yellow-400" : "fill-muted text-muted-foreground/30",
              )}
              aria-hidden="true"
            />
          ))}
        </div>
      )}
      <blockquote className="flex-1 text-sm text-muted-foreground leading-relaxed italic">
        &ldquo;{t.content}&rdquo;
      </blockquote>
      <figcaption className="flex items-center gap-4 border-t border-border pt-6">
        {t.avatar ? (
          <img
            src={t.avatar}
            alt=""
            className="size-10 rounded-full object-cover"
          />
        ) : (
          <div className="size-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
            {t.author.charAt(0)}
          </div>
        )}
        <div>
          <p className="text-sm font-semibold text-foreground">{t.author}</p>
          {(t.role || t.company) && (
            <p className="text-xs text-muted-foreground">
              {[t.role, t.company].filter(Boolean).join(", ")}
            </p>
          )}
        </div>
      </figcaption>
    </figure>
  );
}

/**
 * TestimonialsBlock
 *
 * Customer testimonials in grid or with-image layout.
 */
export function TestimonialsBlock({
  heading,
  subheading,
  testimonials,
  variant = "grid",
}: TestimonialsBlockProps) {
  const [current, setCurrent] = useState(0);

  if (variant === "carousel") {
    const t = testimonials[current];
    return (
      <section className="bg-muted/30 py-16 sm:py-24" aria-label="Customer testimonials">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          {heading && (
            <h2 className="text-center text-2xl font-bold tracking-tight text-foreground mb-12">
              {heading}
            </h2>
          )}
          <div className="mx-auto max-w-2xl">
            <TestimonialCard t={t} />
            {/* dots */}
            <div className="mt-6 flex justify-center gap-2">
              {testimonials.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCurrent(idx)}
                  className={cn(
                    "size-2.5 rounded-full transition-colors",
                    idx === current ? "bg-primary" : "bg-primary/20 hover:bg-primary/40",
                  )}
                  aria-label={`Go to review ${idx + 1}`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (variant === "with-image" && testimonials[0]) {
    const featured = testimonials[0];
    return (
      <section className="bg-background py-16 sm:py-24" aria-label="Customer testimonial">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="lg:grid lg:grid-cols-2 lg:gap-16 items-center">
            <div>
              {heading && (
                <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                  {heading}
                </h2>
              )}
              {subheading && (
                <p className="mt-4 text-base text-muted-foreground">{subheading}</p>
              )}
              <blockquote className="mt-10">
                {featured.rating !== undefined && (
                  <div className="flex gap-0.5 mb-4">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <Star
                        key={i}
                        className={cn(
                          "size-5",
                          i <= featured.rating! ? "fill-yellow-400 text-yellow-400" : "fill-muted text-muted-foreground/30",
                        )}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                )}
                <p className="text-xl font-medium text-foreground italic leading-relaxed">
                  &ldquo;{featured.content}&rdquo;
                </p>
                <figcaption className="mt-6 flex items-center gap-4">
                  {featured.avatar && (
                    <img
                      src={featured.avatar}
                      alt=""
                      className="size-12 rounded-full object-cover"
                    />
                  )}
                  <div>
                    <p className="text-base font-semibold text-foreground">{featured.author}</p>
                    {(featured.role || featured.company) && (
                      <p className="text-sm text-muted-foreground">
                        {[featured.role, featured.company].filter(Boolean).join(", ")}
                      </p>
                    )}
                  </div>
                </figcaption>
              </blockquote>
            </div>
            {/* Additional cards */}
            <div className="mt-16 lg:mt-0 space-y-6">
              {testimonials.slice(1, 3).map((t) => (
                <TestimonialCard key={t.id} t={t} />
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  // grid (default)
  return (
    <section className="bg-muted/30 py-16 sm:py-24" aria-label="Customer testimonials">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        {(heading || subheading) && (
          <div className="max-w-2xl mb-12">
            {heading && (
              <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                {heading}
              </h2>
            )}
            {subheading && (
              <p className="mt-4 text-base text-muted-foreground">{subheading}</p>
            )}
          </div>
        )}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {testimonials.map((t) => (
            <TestimonialCard key={t.id} t={t} />
          ))}
        </div>
      </div>
    </section>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// CTASectionBlock
// ═══════════════════════════════════════════════════════════════════════

/**
 * CTASectionBlock
 *
 * Call-to-action section.
 */
export function CTASectionBlock({
  heading,
  subheading,
  primaryCTA,
  secondaryCTA,
  backgroundClass = "bg-primary",
  variant = "simple-centered",
  image,
}: CTASectionProps) {
  if (variant === "banner") {
    return (
      <section className={cn("relative isolate overflow-hidden", backgroundClass)}>
        <div className="px-6 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-primary-foreground sm:text-4xl">
              {heading}
            </h2>
            {subheading && (
              <p className="mx-auto mt-6 max-w-xl text-lg text-primary-foreground/80">{subheading}</p>
            )}
            {(primaryCTA || secondaryCTA) && (
              <div className="mt-10 flex items-center justify-center gap-6">
                {primaryCTA && (
                  <Link
                    href={primaryCTA.href}
                    className="rounded-lg bg-background px-4 py-3 text-sm font-semibold text-foreground hover:bg-background/90 transition-colors"
                  >
                    {primaryCTA.text}
                  </Link>
                )}
                {secondaryCTA && (
                  <Link
                    href={secondaryCTA.href}
                    className="text-sm font-semibold text-primary-foreground flex items-center gap-1 group"
                  >
                    {secondaryCTA.text}
                    <ArrowRight className="size-4 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
        {/* Decorative blobs */}
        <div className="absolute left-1/2 top-0 -z-10 -translate-x-1/2 blur-3xl" aria-hidden="true">
          <div className="aspect-[1155/678] w-[72.1875rem] bg-linear-to-tr from-background/10 to-background/5 opacity-20" />
        </div>
      </section>
    );
  }

  // simple-centered (default)
  return (
    <section className="bg-background">
      <div className="mx-auto max-w-7xl px-6 py-24 sm:py-32 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {heading}
          </h2>
          {subheading && (
            <p className="mx-auto mt-6 max-w-xl text-lg text-muted-foreground">{subheading}</p>
          )}
          {(primaryCTA || secondaryCTA) && (
            <div className="mt-10 flex items-center justify-center gap-6">
              {primaryCTA && (
                <Link
                  href={primaryCTA.href}
                  className="rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  {primaryCTA.text}
                </Link>
              )}
              {secondaryCTA && (
                <Link
                  href={secondaryCTA.href}
                  className="text-sm font-semibold text-foreground flex items-center gap-1 group"
                >
                  {secondaryCTA.text}
                  <ArrowRight className="size-4 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// NewsletterBlock
// ═══════════════════════════════════════════════════════════════════════

/**
 * NewsletterBlock
 *
 * Email newsletter sign-up section.
 */
export function NewsletterBlock({
  heading,
  subheading,
  placeholderText = "Enter your email",
  buttonText = "Subscribe",
  formAction,
  variant = "centered",
  privacyText,
}: NewsletterBlockProps) {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  if (variant === "split") {
    return (
      <section className="bg-muted/30 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-6 lg:grid lg:grid-cols-2 lg:gap-16 lg:px-8">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              {heading}
            </h2>
            {subheading && (
              <p className="mt-4 text-base text-muted-foreground">{subheading}</p>
            )}
          </div>
          <div className="mt-10 lg:mt-0 flex items-center">
            {submitted ? (
              <p className="text-base font-semibold text-green-600 flex items-center gap-2">
                <CheckCircle className="size-5" />
                Thanks for subscribing!
              </p>
            ) : (
              <form onSubmit={handleSubmit} action={formAction} className="w-full flex gap-3">
                <label htmlFor="nl-split-email" className="sr-only">Email address</label>
                <Input
                  id="nl-split-email"
                  type="email"
                  required
                  placeholder={placeholderText}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="flex-1"
                />
                <Button type="submit">{buttonText}</Button>
              </form>
            )}
          </div>
        </div>
      </section>
    );
  }

  if (variant === "inline") {
    return (
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        {(heading || subheading) && (
          <div className="flex-1">
            {heading && <p className="text-sm font-semibold text-foreground">{heading}</p>}
            {subheading && <p className="text-xs text-muted-foreground">{subheading}</p>}
          </div>
        )}
        {submitted ? (
          <p className="text-sm text-green-600 font-medium flex items-center gap-1">
            <CheckCircle className="size-4" /> Subscribed!
          </p>
        ) : (
          <form onSubmit={handleSubmit} action={formAction} className="flex gap-2">
            <label htmlFor="nl-inline-email" className="sr-only">Email address</label>
            <Input
              id="nl-inline-email"
              type="email"
              required
              placeholder={placeholderText}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-56"
            />
            <Button type="submit" size="sm">{buttonText}</Button>
          </form>
        )}
      </div>
    );
  }

  // centered
  return (
    <section className="bg-background border-y border-border py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {heading}
          </h2>
          {subheading && (
            <p className="mt-4 text-base text-muted-foreground">{subheading}</p>
          )}
          {submitted ? (
            <p className="mt-8 text-base font-semibold text-green-600 flex items-center justify-center gap-2">
              <CheckCircle className="size-5" /> Thanks for subscribing!
            </p>
          ) : (
            <form
              onSubmit={handleSubmit}
              action={formAction}
              className="mt-8 flex flex-col sm:flex-row gap-3 justify-center"
            >
              <label htmlFor="nl-center-email" className="sr-only">Email address</label>
              <Input
                id="nl-center-email"
                type="email"
                required
                placeholder={placeholderText}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="sm:w-72"
              />
              <Button type="submit">{buttonText}</Button>
            </form>
          )}
          {privacyText && (
            <p className="mt-4 text-xs text-muted-foreground">{privacyText}</p>
          )}
        </div>
      </div>
    </section>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// StatsBlock
// ═══════════════════════════════════════════════════════════════════════

export interface Stat {
  value: string;
  label: string;
  description?: string;
}

export interface StatsBlockProps {
  heading?: string;
  subheading?: string;
  stats: Stat[];
  backgroundClass?: string;
}

/**
 * StatsBlock
 *
 * Key numbers / statistics section.
 */
export function StatsBlock({ heading, subheading, stats, backgroundClass }: StatsBlockProps) {
  return (
    <section className={cn("py-16 sm:py-24", backgroundClass ?? "bg-muted/30")}>
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        {(heading || subheading) && (
          <div className="max-w-2xl mx-auto text-center mb-16">
            {heading && (
              <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                {heading}
              </h2>
            )}
            {subheading && (
              <p className="mt-4 text-base text-muted-foreground">{subheading}</p>
            )}
          </div>
        )}
        <dl
          className={cn(
            "grid gap-10 text-center",
            stats.length === 3 ? "sm:grid-cols-3" :
            stats.length === 4 ? "sm:grid-cols-2 lg:grid-cols-4" :
            "sm:grid-cols-2 lg:grid-cols-3",
          )}
        >
          {stats.map((stat, idx) => (
            <div key={idx} className="flex flex-col gap-1">
              <dt className="text-sm text-muted-foreground">{stat.label}</dt>
              <dd className="text-5xl font-bold tracking-tight text-primary">
                {stat.value}
              </dd>
              {stat.description && (
                <p className="text-xs text-muted-foreground mt-1">{stat.description}</p>
              )}
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export type {
  FeaturesBlockProps,
  TestimonialsBlockProps,
  CTASectionProps,
  NewsletterBlockProps,
};
