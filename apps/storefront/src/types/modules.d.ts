/**
 * Module declarations for packages whose bundler-only exports don't
 * expose a .d.ts that TypeScript's `moduleResolution: "bundler"` can
 * resolve from the workspace root `node_modules`.
 *
 * @tabler/icons-react ships types alongside the ESM build, but in the
 * npm-workspaces monorepo the hoisted CJS entry gets picked up by tsc
 * (moduleResolution: "bundler") before the types are found.  The root
 * project works because Next.js's TS plugin enriches resolution.
 *
 * This ambient wildcard declaration lets the storefront zone compile;
 * the actual runtime types are still enforced by the bundler.
 */

declare module '@tabler/icons-react' {
  import type { ComponentType, SVGAttributes } from 'react';

  export interface TablerIconProps extends SVGAttributes<SVGSVGElement> {
    size?: string | number;
    stroke?: string | number;
    color?: string;
  }

  type TablerIcon = ComponentType<TablerIconProps>;

  // Social / brand icons used by storefront
  export const IconBrandFacebook: TablerIcon;
  export const IconBrandInstagram: TablerIcon;
  export const IconBrandLinkedin: TablerIcon;
  export const IconBrandX: TablerIcon;
  export const IconBrandYoutube: TablerIcon;
  export const IconBrandTwitter: TablerIcon;
  export const IconBrandWhatsapp: TablerIcon;
  export const IconBrandTiktok: TablerIcon;
  export const IconBrandPinterest: TablerIcon;

  // Utility icons used by storefront
  export const IconMail: TablerIcon;
  export const IconPhone: TablerIcon;
  export const IconMapPin: TablerIcon;
  export const IconWorld: TablerIcon;
  export const IconShoppingCart: TablerIcon;
  export const IconHeart: TablerIcon;
  export const IconUser: TablerIcon;
  export const IconSearch: TablerIcon;
  export const IconMenu2: TablerIcon;
  export const IconX: TablerIcon;
  export const IconChevronDown: TablerIcon;
  export const IconChevronRight: TablerIcon;
  export const IconChevronLeft: TablerIcon;
  export const IconStar: TablerIcon;
  export const IconStarFilled: TablerIcon;
  export const IconStarHalfFilled: TablerIcon;
  export const IconTruck: TablerIcon;
  export const IconShieldCheck: TablerIcon;
  export const IconClock: TablerIcon;
  export const IconArrowRight: TablerIcon;
  export const IconArrowLeft: TablerIcon;
  export const IconMinus: TablerIcon;
  export const IconPlus: TablerIcon;
  export const IconTrash: TablerIcon;
  export const IconCheck: TablerIcon;
  export const IconAlertCircle: TablerIcon;
  export const IconInfoCircle: TablerIcon;
  export const IconLoader2: TablerIcon;
  export const IconEye: TablerIcon;
  export const IconShare: TablerIcon;
  export const IconCopy: TablerIcon;
  export const IconExternalLink: TablerIcon;
  export const IconFilter: TablerIcon;
  export const IconSortAscending: TablerIcon;
  export const IconSortDescending: TablerIcon;
  export const IconGridDots: TablerIcon;
  export const IconList: TablerIcon;
  export const IconTag: TablerIcon;
  export const IconDiscount2: TablerIcon;
  export const IconGift: TablerIcon;
  export const IconCreditCard: TablerIcon;
  export const IconReceipt: TablerIcon;
  export const IconPackage: TablerIcon;
  export const IconHome: TablerIcon;
  export const IconCategory: TablerIcon;

  // Catch-all for any other icon imports
  const icon: TablerIcon;
  export default icon;
}
