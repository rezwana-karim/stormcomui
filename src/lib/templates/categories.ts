/**
 * Template Categories and Subcategories Data
 * 
 * Predefined template categories with icons and descriptions.
 */

import type { TemplateCategory, TemplateSubcategory } from './types';

/**
 * All available template categories
 */
export const templateCategories: Omit<TemplateCategory, 'id'>[] = [
  {
    name: 'E-commerce',
    slug: 'ecommerce',
    description: 'Online stores for selling physical products, fashion, electronics, and more',
    icon: 'shopping-cart',
    sortOrder: 1,
    isActive: true,
  },
  {
    name: 'Food & Restaurant',
    slug: 'food-restaurant',
    description: 'Restaurant menus, food delivery, cafes, and grocery stores',
    icon: 'chef-hat',
    sortOrder: 2,
    isActive: true,
  },
  {
    name: 'Services',
    slug: 'services',
    description: 'Service-based businesses like salons, consulting, healthcare, and fitness',
    icon: 'briefcase',
    sortOrder: 3,
    isActive: true,
  },
  {
    name: 'Portfolio',
    slug: 'portfolio',
    description: 'Showcase creative work, photography, design, and personal branding',
    icon: 'palette',
    sortOrder: 4,
    isActive: true,
  },
  {
    name: 'Blog',
    slug: 'blog',
    description: 'Personal blogs, magazines, and news websites',
    icon: 'article',
    sortOrder: 5,
    isActive: true,
  },
  {
    name: 'Other',
    slug: 'other',
    description: 'Events, nonprofits, landing pages, and specialized templates',
    icon: 'apps',
    sortOrder: 6,
    isActive: true,
  },
];

/**
 * All available template subcategories organized by parent category
 */
export const templateSubcategories: Record<string, Omit<TemplateSubcategory, 'id' | 'categoryId'>[]> = {
  ecommerce: [
    {
      name: "Men's Fashion",
      slug: 'mens-fashion',
      description: "Men's clothing, accessories, and fashion stores",
      icon: 'shirt',
      sortOrder: 1,
      isActive: true,
    },
    {
      name: "Women's Fashion",
      slug: 'womens-fashion',
      description: "Women's clothing, accessories, and fashion boutiques",
      icon: 'dress',
      sortOrder: 2,
      isActive: true,
    },
    {
      name: 'Electronics',
      slug: 'electronics',
      description: 'Gadgets, computers, phones, and tech products',
      icon: 'device-mobile',
      sortOrder: 3,
      isActive: true,
    },
    {
      name: 'Generic Store',
      slug: 'generic-store',
      description: 'Multi-purpose e-commerce templates for any product type',
      icon: 'shopping-bag',
      sortOrder: 4,
      isActive: true,
    },
    {
      name: 'Kids & Baby',
      slug: 'kids-baby',
      description: 'Children clothing, toys, and baby products',
      icon: 'baby-carriage',
      sortOrder: 5,
      isActive: true,
    },
    {
      name: 'Home & Living',
      slug: 'home-living',
      description: 'Furniture, home decor, and lifestyle products',
      icon: 'home',
      sortOrder: 6,
      isActive: true,
    },
    {
      name: 'Jewelry & Accessories',
      slug: 'jewelry-accessories',
      description: 'Jewelry, watches, and luxury accessories',
      icon: 'diamond',
      sortOrder: 7,
      isActive: true,
    },
    {
      name: 'Sports & Outdoor',
      slug: 'sports-outdoor',
      description: 'Sports equipment, outdoor gear, and activewear',
      icon: 'run',
      sortOrder: 8,
      isActive: true,
    },
  ],
  'food-restaurant': [
    {
      name: 'Restaurant',
      slug: 'restaurant',
      description: 'Full-service restaurants with menu and reservation features',
      icon: 'tools-kitchen-2',
      sortOrder: 1,
      isActive: true,
    },
    {
      name: 'Cafe & Bakery',
      slug: 'cafe-bakery',
      description: 'Coffee shops, bakeries, and casual dining',
      icon: 'coffee',
      sortOrder: 2,
      isActive: true,
    },
    {
      name: 'Food Delivery',
      slug: 'food-delivery',
      description: 'Online food ordering and delivery services',
      icon: 'bike',
      sortOrder: 3,
      isActive: true,
    },
    {
      name: 'Grocery',
      slug: 'grocery',
      description: 'Online grocery stores and supermarkets',
      icon: 'basket',
      sortOrder: 4,
      isActive: true,
    },
  ],
  services: [
    {
      name: 'Salon & Spa',
      slug: 'salon-spa',
      description: 'Beauty salons, spas, and wellness centers',
      icon: 'scissors',
      sortOrder: 1,
      isActive: true,
    },
    {
      name: 'Consulting',
      slug: 'consulting',
      description: 'Business consulting and professional services',
      icon: 'chart-line',
      sortOrder: 2,
      isActive: true,
    },
    {
      name: 'Healthcare',
      slug: 'healthcare',
      description: 'Medical clinics, dental practices, and healthcare providers',
      icon: 'heart-rate-monitor',
      sortOrder: 3,
      isActive: true,
    },
    {
      name: 'Fitness',
      slug: 'fitness',
      description: 'Gyms, personal training, and fitness studios',
      icon: 'barbell',
      sortOrder: 4,
      isActive: true,
    },
    {
      name: 'Education',
      slug: 'education',
      description: 'Online courses, tutoring, and educational institutions',
      icon: 'school',
      sortOrder: 5,
      isActive: true,
    },
  ],
  portfolio: [
    {
      name: 'Photography',
      slug: 'photography',
      description: 'Photography portfolios and galleries',
      icon: 'camera',
      sortOrder: 1,
      isActive: true,
    },
    {
      name: 'Art & Design',
      slug: 'art-design',
      description: 'Artists, designers, and creative professionals',
      icon: 'brush',
      sortOrder: 2,
      isActive: true,
    },
    {
      name: 'Personal Brand',
      slug: 'personal-brand',
      description: 'Personal websites and professional portfolios',
      icon: 'user-circle',
      sortOrder: 3,
      isActive: true,
    },
  ],
  blog: [
    {
      name: 'Personal Blog',
      slug: 'personal-blog',
      description: 'Personal blogging and lifestyle content',
      icon: 'pencil',
      sortOrder: 1,
      isActive: true,
    },
    {
      name: 'Magazine',
      slug: 'magazine',
      description: 'Online magazines and editorial content',
      icon: 'book',
      sortOrder: 2,
      isActive: true,
    },
    {
      name: 'News',
      slug: 'news',
      description: 'News websites and media publications',
      icon: 'news',
      sortOrder: 3,
      isActive: true,
    },
  ],
  other: [
    {
      name: 'Event',
      slug: 'event',
      description: 'Event landing pages, conferences, and weddings',
      icon: 'calendar-event',
      sortOrder: 1,
      isActive: true,
    },
    {
      name: 'Nonprofit',
      slug: 'nonprofit',
      description: 'Charity organizations and nonprofit websites',
      icon: 'heart-handshake',
      sortOrder: 2,
      isActive: true,
    },
    {
      name: 'Landing Page',
      slug: 'landing-page',
      description: 'Single-page marketing and product landing pages',
      icon: 'rocket',
      sortOrder: 3,
      isActive: true,
    },
  ],
};

/**
 * Get category icon component name from Tabler Icons
 */
export function getCategoryIcon(iconName: string): string {
  const iconMap: Record<string, string> = {
    'shopping-cart': 'IconShoppingCart',
    'chef-hat': 'IconChefHat',
    'briefcase': 'IconBriefcase',
    'palette': 'IconPalette',
    'article': 'IconArticle',
    'apps': 'IconApps',
  };
  return iconMap[iconName] || 'IconBox';
}

/**
 * Get subcategory icon component name from Tabler Icons
 */
export function getSubcategoryIcon(iconName: string): string {
  const iconMap: Record<string, string> = {
    'shirt': 'IconShirt',
    'dress': 'IconHanger',
    'device-mobile': 'IconDeviceMobile',
    'shopping-bag': 'IconShoppingBag',
    'baby-carriage': 'IconBabyCarriage',
    'home': 'IconHome',
    'diamond': 'IconDiamond',
    'run': 'IconRun',
    'tools-kitchen-2': 'IconToolsKitchen2',
    'coffee': 'IconCoffee',
    'bike': 'IconBike',
    'basket': 'IconBasket',
    'scissors': 'IconScissors',
    'chart-line': 'IconChartLine',
    'heart-rate-monitor': 'IconHeartRateMonitor',
    'barbell': 'IconBarbell',
    'school': 'IconSchool',
    'camera': 'IconCamera',
    'brush': 'IconBrush',
    'user-circle': 'IconUserCircle',
    'pencil': 'IconPencil',
    'book': 'IconBook',
    'news': 'IconNews',
    'calendar-event': 'IconCalendarEvent',
    'heart-handshake': 'IconHeartHandshake',
    'rocket': 'IconRocket',
  };
  return iconMap[iconName] || 'IconBox';
}
