"use client";
/**
 * Reviews Section Block
 *
 * Ported from tailwind-css-prebuild-ui-themes ecommerce/reviews.
 * Three variants:
 *  - simple   : list with avatars and star ratings
 *  - grid     : multi-column card grid
 *  - with-summary : aggregate score + breakdown on the left
 *
 * All colours use CSS theme variables.
 */

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ReviewsSectionProps, Review, ReviewsSummary } from "../types";

// ── Star row ──────────────────────────────────────────────────────────
function StarRow({
  rating,
  size = "sm",
}: {
  rating: number;
  size?: "xs" | "sm" | "md";
}) {
  const cls = {
    xs: "size-3",
    sm: "size-4",
    md: "size-5",
  }[size];

  return (
    <span className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={cn(
            cls,
            i <= Math.round(rating)
              ? "fill-yellow-400 text-yellow-400"
              : "fill-muted text-muted-foreground/30",
          )}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

// ── Avatar placeholder ────────────────────────────────────────────────
function Avatar({ name }: { name: string }) {
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div
      className="size-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary shrink-0"
      aria-hidden="true"
    >
      {initials}
    </div>
  );
}

// ── Breakdown bar (for with-summary variant) ──────────────────────────
function BreakdownBar({
  label,
  count,
  total,
}: {
  label: string;
  count: number;
  total: number;
}) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="w-12 text-right text-muted-foreground">{label}</span>
      <div
        className="flex-1 overflow-hidden rounded-full bg-muted h-2"
        aria-hidden="true"
      >
        <div
          className="h-full rounded-full bg-yellow-400 transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="w-8 text-xs text-muted-foreground">{pct}%</span>
    </div>
  );
}

// ── Rating summary ────────────────────────────────────────────────────
function RatingSummary({ summary }: { summary: ReviewsSummary }) {
  const labels = ["5 stars", "4 stars", "3 stars", "2 stars", "1 star"];
  return (
    <div aria-label="Review summary">
      <div className="flex items-start gap-4 mb-6">
        <div>
          <p className="text-5xl font-bold text-foreground leading-none">
            {summary.average.toFixed(1)}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">out of 5</p>
        </div>
        <div className="mt-1">
          <StarRow rating={summary.average} size="md" />
          <p className="mt-1 text-sm text-muted-foreground">
            {summary.total.toLocaleString()} reviews
          </p>
        </div>
      </div>
      <div className="space-y-2">
        {summary.breakdown.map((count, idx) => (
          <BreakdownBar
            key={idx}
            label={labels[idx]}
            count={count}
            total={summary.total}
          />
        ))}
      </div>
    </div>
  );
}

// ── Review card ───────────────────────────────────────────────────────
function ReviewCard({
  review,
  variant,
}: {
  review: Review;
  variant: "simple" | "grid";
}) {
  if (variant === "simple") {
    return (
      <div className="flex gap-4 py-6 border-b border-border last:border-0">
        {review.avatar ? (
          <img
            src={review.avatar}
            alt=""
            className="size-10 rounded-full object-cover shrink-0"
          />
        ) : (
          <Avatar name={review.author} />
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-foreground">{review.author}</p>
            <time className="text-xs text-muted-foreground shrink-0">{review.date}</time>
          </div>
          <StarRow rating={review.rating} size="xs" />
          {review.title && (
            <p className="mt-1 text-sm font-medium text-foreground">{review.title}</p>
          )}
          <p className="mt-1 text-sm text-muted-foreground leading-relaxed line-clamp-4">
            {review.content}
          </p>
          {review.verified && (
            <p className="mt-1 text-xs text-green-600 font-medium">✓ Verified Purchase</p>
          )}
        </div>
      </div>
    );
  }

  // grid card
  return (
    <article className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <StarRow rating={review.rating} size="sm" />
        <time className="text-xs text-muted-foreground">{review.date}</time>
      </div>
      {review.title && (
        <h3 className="text-sm font-semibold text-foreground">{review.title}</h3>
      )}
      <p className="flex-1 text-sm text-muted-foreground leading-relaxed line-clamp-5">
        {review.content}
      </p>
      <div className="flex items-center gap-3">
        {review.avatar ? (
          <img
            src={review.avatar}
            alt=""
            className="size-8 rounded-full object-cover"
          />
        ) : (
          <div
            className="size-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary"
            aria-hidden="true"
          >
            {review.author.charAt(0).toUpperCase()}
          </div>
        )}
        <div>
          <p className="text-xs font-semibold text-foreground">{review.author}</p>
          {review.verified && (
            <p className="text-xs text-green-600">Verified Purchase</p>
          )}
        </div>
      </div>
    </article>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// ReviewsSectionBlock
// ═══════════════════════════════════════════════════════════════════════

/**
 * ReviewsSectionBlock
 *
 * Product / store reviews display with multiple layout variants.
 * @example
 * <ReviewsSectionBlock
 *   variant="with-summary"
 *   heading="Customer Reviews"
 *   summary={{ average: 4.7, total: 238, breakdown: [182, 38, 11, 5, 2] }}
 *   reviews={reviews}
 * />
 */
export function ReviewsSectionBlock({
  reviews,
  summary,
  heading,
  variant = "simple",
}: ReviewsSectionProps) {
  return (
    <section
      aria-labelledby={heading ? "reviews-heading" : undefined}
      className="bg-background"
    >
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        {heading && (
          <h2
            id="reviews-heading"
            className="text-2xl font-bold tracking-tight text-foreground mb-10"
          >
            {heading}
          </h2>
        )}

        {variant === "with-summary" && summary ? (
          <div className="lg:grid lg:grid-cols-12 lg:gap-x-12">
            {/* Summary sidebar */}
            <div className="lg:col-span-4 mb-12 lg:mb-0">
              <RatingSummary summary={summary} />
            </div>
            {/* Review list */}
            <div className="lg:col-span-8">
              <div className="divide-y divide-border">
                {reviews.map((review) => (
                  <ReviewCard key={review.id} review={review} variant="simple" />
                ))}
              </div>
            </div>
          </div>
        ) : variant === "grid" ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {reviews.map((review) => (
              <ReviewCard key={review.id} review={review} variant="grid" />
            ))}
          </div>
        ) : (
          /* simple list */
          <div className="divide-y divide-border">
            {reviews.map((review) => (
              <ReviewCard key={review.id} review={review} variant="simple" />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export type { ReviewsSectionProps, Review, ReviewsSummary };
