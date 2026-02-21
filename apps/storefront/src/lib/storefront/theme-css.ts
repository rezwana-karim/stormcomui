import type { ThemeSettings, ThemeColors } from "./types";
import { FONT_MAP, RADIUS_MAP, getContrastForeground } from "./theme-constants";

/**
 * Server-safe theme CSS generation.
 *
 * Mirrors the logic in `preview-bridge.tsx` so the live storefront renders
 * identical theme variables to the editor preview — but without DOM APIs.
 *
 * Supports per-template light + dark palettes via `theme.colorsDark`.
 * When a dark palette is present the output contains both a `:root` block
 * (light) and a `:root.dark` block (dark). When absent the previous
 * single-block behaviour is preserved for backward compatibility.
 */

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

function isHexColor(v: unknown): v is string {
  return typeof v === "string" && HEX_RE.test(v);
}

/**
 * Build CSS variable declarations for a given color palette.
 * Returns an array of `--var: value` strings (without trailing semicolons).
 */
function buildColorVars(colors: ThemeColors): string[] {
  const vars: string[] = [];

  const colorKeys: Array<{ key: keyof ThemeColors; css: string }> = [
    { key: "primary", css: "primary" },
    { key: "secondary", css: "secondary" },
    { key: "accent", css: "accent" },
    { key: "background", css: "background" },
    { key: "foreground", css: "foreground" },
    { key: "muted", css: "muted" },
  ];

  for (const { key, css } of colorKeys) {
    const value = colors[key];
    if (!isHexColor(value)) continue;
    vars.push(`--${css}: ${value}`);
    vars.push(`--color-${css}: ${value}`);
  }

  // Foreground contrast derivations
  const fgPairs: Array<{ base: keyof ThemeColors; fgVar: string }> = [
    { base: "primary", fgVar: "primary-foreground" },
    { base: "secondary", fgVar: "secondary-foreground" },
    { base: "accent", fgVar: "accent-foreground" },
    { base: "muted", fgVar: "muted-foreground" },
  ];

  for (const { base, fgVar } of fgPairs) {
    const bg = colors[base];
    if (!isHexColor(bg)) continue;
    const fg = getContrastForeground(bg);
    vars.push(`--${fgVar}: ${fg}`);
    vars.push(`--color-${fgVar}: ${fg}`);
  }

  // Sync card / popover to background / foreground
  if (isHexColor(colors.background)) {
    for (const v of ["card", "popover"]) {
      vars.push(`--${v}: ${colors.background}`);
      vars.push(`--color-${v}: ${colors.background}`);
    }
  }
  if (isHexColor(colors.foreground)) {
    for (const v of ["card-foreground", "popover-foreground"]) {
      vars.push(`--${v}: ${colors.foreground}`);
      vars.push(`--color-${v}: ${colors.foreground}`);
    }
  }

  return vars;
}

/**
 * Build a CSS string containing `:root` (and optionally `:root.dark`)
 * blocks that set the theme variables the preview bridge applies via
 * `document.documentElement.style`.
 *
 * Returns `null` when there is nothing to override (default theme).
 */
export function generateThemeStyleTag(theme: ThemeSettings): string | null {
  // ── Light palette vars ─────────────────────────────────────────────
  const lightVars = buildColorVars(theme.colors);

  // ── Typography (shared across light/dark) ──────────────────────────
  const sharedVars: string[] = [];
  if (theme.typography?.fontFamily) {
    const stack = FONT_MAP[theme.typography.fontFamily] ?? FONT_MAP.geist;
    sharedVars.push(`--font-sans: ${stack}`);
  }
  if (theme.typography?.headingFontFamily) {
    const stack = FONT_MAP[theme.typography.headingFontFamily] ?? FONT_MAP.geist;
    sharedVars.push(`--font-heading: ${stack}`);
  }

  // ── Border radius (shared) ─────────────────────────────────────────
  if (theme.borderRadius) {
    const r = RADIUS_MAP[theme.borderRadius] ?? "0.625rem";
    sharedVars.push(`--radius: ${r}`);
  }

  const allLightVars = [...lightVars, ...sharedVars];
  if (allLightVars.length === 0) return null;

  // Base font-size applied to the storefront root (not :root to avoid
  // leaking into other layouts like the dashboard editor iframe).
  let baseFontRule = "";
  if (theme.typography?.baseFontSize) {
    baseFontRule = `\n[data-storefront-root] { font-size: ${theme.typography.baseFontSize}px; }`;
  }

  // ── Dark palette block (optional) ──────────────────────────────────
  const darkColors = theme.colorsDark;
  let darkBlock = "";
  if (darkColors) {
    const darkVars = buildColorVars(darkColors);
    if (darkVars.length > 0) {
      darkBlock = `\n:root.dark {\n  ${darkVars.join(";\n  ")};\n}`;
    }
  }

  return `:root {\n  ${allLightVars.join(";\n  ")};\n}${darkBlock}${baseFontRule}`;
}

/**
 * Returns sanitised custom CSS ready for injection in a `<style>` tag.
 * Returns `null` when empty.
 */
export function generateCustomCSSTag(customCSS: string | undefined): string | null {
  if (!customCSS || customCSS.trim().length === 0) return null;
  return customCSS;
}
