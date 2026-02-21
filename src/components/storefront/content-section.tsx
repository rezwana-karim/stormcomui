/**
 * Content Section Renderer
 *
 * Renders a flexible content section composed of block primitives
 * (text, image, video, CTA, spacer, divider, feature-grid, icon-list).
 * Server Component — no client interactivity needed for static rendering.
 */

import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type {
  ContentSection as ContentSectionConfig,
  Block,
  TextBlock,
  ImageBlock,
  ImageWithTextBlock,
  VideoBlock,
  CTAButtonBlock,
  SpacerBlock,
  DividerBlock,
  FeatureGridBlock,
  IconListBlock,
  TrustBadgeIcon,
} from "@/lib/storefront/types";
import {
  Truck,
  Shield,
  Star,
  Clock,
  Heart,
  Check,
  RefreshCw,
  Award,
} from "lucide-react";

// ── Icon mapping (shared with trust-badges) ────────────────────────────

const ICON_MAP: Record<TrustBadgeIcon, React.ElementType> = {
  truck: Truck,
  shield: Shield,
  star: Star,
  clock: Clock,
  heart: Heart,
  check: Check,
  refresh: RefreshCw,
  award: Award,
};

// ── Padding / max-width utility maps ───────────────────────────────────

const PADDING_MAP: Record<NonNullable<ContentSectionConfig["padding"]>, string> = {
  none: "py-0",
  sm: "py-6",
  md: "py-12",
  lg: "py-20",
};

const MAX_WIDTH_MAP: Record<NonNullable<ContentSectionConfig["maxWidth"]>, string> = {
  full: "max-w-full",
  xl: "max-w-xl",
  "2xl": "max-w-2xl",
  "4xl": "max-w-4xl",
  "6xl": "max-w-6xl",
};

// ── Block renderers ────────────────────────────────────────────────────

function TextBlockRenderer({ block }: { block: TextBlock }) {
  const sizeMap: Record<TextBlock["fontSize"], string> = {
    sm: "text-sm",
    base: "text-base",
    lg: "text-lg",
    xl: "text-xl",
  };

  const alignMap: Record<TextBlock["alignment"], string> = {
    left: "text-left",
    center: "text-center",
    right: "text-right",
  };

  return (
    <div
      className={cn(
        "prose prose-neutral max-w-none dark:prose-invert",
        sizeMap[block.fontSize],
        alignMap[block.alignment],
      )}
      dangerouslySetInnerHTML={{ __html: block.content }}
    />
  );
}

function ImageBlockRenderer({ block }: { block: ImageBlock }) {
  const aspectMap: Record<ImageBlock["aspectRatio"], string> = {
    "16:9": "aspect-video",
    "4:3": "aspect-4/3",
    "1:1": "aspect-square",
    auto: "",
  };

  const image = (
    <figure className="space-y-2">
      <div className={cn("relative overflow-hidden rounded-lg", aspectMap[block.aspectRatio])}>
        <Image
          src={block.imageUrl}
          alt={block.altText}
          fill
          className="object-cover"
          unoptimized
          sizes="(max-width: 768px) 100vw, 80vw"
        />
      </div>
      {block.caption && (
        <figcaption className="text-sm text-muted-foreground text-center">
          {block.caption}
        </figcaption>
      )}
    </figure>
  );

  if (block.link) {
    return (
      <Link href={block.link} className="block hover:opacity-90 transition-opacity">
        {image}
      </Link>
    );
  }

  return image;
}

function ImageWithTextBlockRenderer({ block }: { block: ImageWithTextBlock }) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 md:grid-cols-2 gap-8 items-center",
        block.imagePosition === "right" && "md:[&>:first-child]:order-2",
      )}
    >
      <div className="relative aspect-video overflow-hidden rounded-lg">
        <Image
          src={block.imageUrl}
          alt={block.altText}
          fill
          className="object-cover"
          unoptimized
          sizes="(max-width: 768px) 100vw, 50vw"
        />
      </div>
      <div className="space-y-4">
        <h3 className="text-2xl font-bold">{block.title}</h3>
        <div
          className="prose prose-neutral max-w-none dark:prose-invert"
          dangerouslySetInnerHTML={{ __html: block.content }}
        />
        {block.ctaText && block.ctaLink && (
          <Button asChild>
            <Link href={block.ctaLink}>{block.ctaText}</Link>
          </Button>
        )}
      </div>
    </div>
  );
}

function VideoBlockRenderer({ block }: { block: VideoBlock }) {
  const aspectMap: Record<VideoBlock["aspectRatio"], string> = {
    "16:9": "aspect-video",
    "4:3": "aspect-4/3",
    "1:1": "aspect-square",
  };

  // Convert YouTube / Vimeo watch URLs to embed URLs
  const getEmbedUrl = (url: string): string => {
    const ytMatch = url.match(
      /(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]+)/,
    );
    if (ytMatch) return `https://www.youtube-nocookie.com/embed/${ytMatch[1]}`;

    const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
    if (vimeoMatch) return `https://player.vimeo.com/video/${vimeoMatch[1]}`;

    return url;
  };

  return (
    <div className="space-y-2">
      <div className={cn("relative overflow-hidden rounded-lg", aspectMap[block.aspectRatio])}>
        <iframe
          src={getEmbedUrl(block.videoUrl)}
          title={block.title ?? "Embedded video"}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 w-full h-full border-0"
          loading="lazy"
        />
      </div>
      {block.title && (
        <p className="text-sm text-muted-foreground text-center">{block.title}</p>
      )}
    </div>
  );
}

function CTAButtonBlockRenderer({ block }: { block: CTAButtonBlock }) {
  const alignMap: Record<CTAButtonBlock["alignment"], string> = {
    left: "justify-start",
    center: "justify-center",
    right: "justify-end",
  };

  const sizeMap: Record<CTAButtonBlock["size"], "sm" | "default" | "lg"> = {
    sm: "sm",
    md: "default",
    lg: "lg",
  };

  const variantMap: Record<CTAButtonBlock["variant"], "default" | "secondary" | "outline"> = {
    primary: "default",
    secondary: "secondary",
    outline: "outline",
  };

  return (
    <div className={cn("flex", alignMap[block.alignment])}>
      <Button asChild variant={variantMap[block.variant]} size={sizeMap[block.size]}>
        <Link href={block.link}>{block.text}</Link>
      </Button>
    </div>
  );
}

function SpacerBlockRenderer({ block }: { block: SpacerBlock }) {
  return <div style={{ height: `${block.height}px` }} aria-hidden="true" />;
}

function DividerBlockRenderer({ block }: { block: DividerBlock }) {
  return (
    <hr
      className="border-0"
      style={{
        borderTopStyle: block.style,
        borderTopWidth: `${block.thickness}px`,
        borderTopColor: block.color ?? "currentColor",
        opacity: block.color ? 1 : 0.2,
      }}
    />
  );
}

function FeatureGridBlockRenderer({ block }: { block: FeatureGridBlock }) {
  const colMap: Record<number, string> = {
    2: "grid-cols-1 sm:grid-cols-2",
    3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
    4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
  };

  return (
    <div className={cn("grid gap-6", colMap[block.columns] ?? colMap[3])}>
      {block.features.map((feature) => {
        const Icon = ICON_MAP[feature.icon] ?? Check;
        return (
          <div key={feature.id} className="flex flex-col items-center text-center p-6 rounded-lg border bg-card">
            <div className="p-3 rounded-full bg-primary/10 text-primary mb-4">
              <Icon className="h-6 w-6" aria-hidden="true" />
            </div>
            <h4 className="font-semibold mb-1">{feature.title}</h4>
            <p className="text-sm text-muted-foreground">{feature.description}</p>
          </div>
        );
      })}
    </div>
  );
}

function IconListBlockRenderer({ block }: { block: IconListBlock }) {
  return (
    <ul className="space-y-3" role="list">
      {block.items.map((item) => {
        const Icon = ICON_MAP[item.icon] ?? Check;
        return (
          <li key={item.id} className="flex items-start gap-3">
            <Icon className="h-5 w-5 text-primary mt-0.5 shrink-0" aria-hidden="true" />
            <span>{item.text}</span>
          </li>
        );
      })}
    </ul>
  );
}

// ── Block dispatcher ───────────────────────────────────────────────────

function BlockRenderer({ block }: { block: Block }) {
  if (!block.enabled) return null;

  switch (block.type) {
    case "text":
      return <TextBlockRenderer block={block} />;
    case "image":
      return <ImageBlockRenderer block={block} />;
    case "image-with-text":
      return <ImageWithTextBlockRenderer block={block} />;
    case "video":
      return <VideoBlockRenderer block={block} />;
    case "cta-button":
      return <CTAButtonBlockRenderer block={block} />;
    case "spacer":
      return <SpacerBlockRenderer block={block} />;
    case "divider":
      return <DividerBlockRenderer block={block} />;
    case "feature-grid":
      return <FeatureGridBlockRenderer block={block} />;
    case "icon-list":
      return <IconListBlockRenderer block={block} />;
    default:
      return null;
  }
}

// ── Main section component ─────────────────────────────────────────────

interface ContentSectionProps {
  config: ContentSectionConfig;
}

export function ContentSectionRenderer({ config }: ContentSectionProps) {
  if (!config.enabled) return null;

  const sortedBlocks = [...config.blocks].sort((a, b) => a.order - b.order);
  const padding = PADDING_MAP[config.padding ?? "md"];
  const maxWidth = MAX_WIDTH_MAP[config.maxWidth ?? "6xl"];

  return (
    <section
      data-section-id="content"
      className={cn("container mx-auto px-4", padding)}
      style={config.backgroundColor ? { backgroundColor: config.backgroundColor } : undefined}
    >
      <div className={cn("mx-auto space-y-8", maxWidth)}>
        {/* Section heading */}
        {(config.title || config.subtitle) && (
          <div className="space-y-2 text-center">
            {config.title && (
              <h2 className="text-3xl font-bold tracking-tight">{config.title}</h2>
            )}
            {config.subtitle && (
              <p className="text-muted-foreground text-lg">{config.subtitle}</p>
            )}
          </div>
        )}

        {/* Block list */}
        {sortedBlocks.map((block) => (
          <BlockRenderer key={block.id} block={block} />
        ))}
      </div>
    </section>
  );
}
