/**
 * Predefined Store Templates
 * 
 * Default templates for each subcategory with complete configurations.
 */

import type { StorefrontConfig } from '@/lib/storefront/types';
import type { StoreTemplate } from './types';

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Create a base storefront config with customizable options
 */
function createBaseConfig(options: {
  templateId?: 'modern' | 'classic' | 'bold' | 'elegant' | 'minimal' | 'boutique';
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  heroStyle?: 'gradient' | 'image' | 'minimal' | 'split' | 'video';
  backgroundGradient?: string;
}): StorefrontConfig {
  const {
    templateId = 'modern',
    primaryColor = '#4F46E5',
    secondaryColor = '#10B981',
    accentColor = '#F59E0B',
    heroTitle = 'Welcome to Our Store',
    heroSubtitle = 'Discover amazing products curated just for you',
    heroStyle = 'gradient',
    backgroundGradient = 'from-blue-50 via-indigo-50 to-purple-50',
  } = options;

  return {
    version: 1,
    theme: {
      templateId,
      colors: {
        primary: primaryColor,
        secondary: secondaryColor,
        accent: accentColor,
        background: '#FFFFFF',
        foreground: '#111827',
        muted: '#F3F4F6',
      },
      typography: {
        fontFamily: 'geist',
        baseFontSize: 16,
        headingScale: 1.25,
      },
      layout: 'full-width',
      borderRadius: 'lg',
    },
    hero: {
      enabled: true,
      style: heroStyle,
      title: heroTitle,
      subtitle: heroSubtitle,
      backgroundGradient,
      overlayOpacity: 0,
      alignment: 'center',
      minHeight: 'lg',
      primaryCTA: {
        text: 'Shop Now',
        link: '/products',
        variant: 'primary',
      },
      secondaryCTA: {
        text: 'Browse Categories',
        link: '/categories',
        variant: 'outline',
      },
    },
    featuredProducts: {
      enabled: true,
      title: 'Featured Products',
      subtitle: 'Hand-picked favorites just for you',
      showViewAll: true,
      productsCount: 8,
      cardStyle: 'standard',
      columns: {
        mobile: 1,
        tablet: 2,
        desktop: 4,
      },
    },
    categories: {
      enabled: true,
      title: 'Shop by Category',
      subtitle: 'Find what you need',
      showViewAll: true,
      maxCategories: 6,
      displayStyle: 'grid',
    },
    discountBanners: [],
    trustBadges: {
      enabled: true,
      badges: [
        {
          id: 'shipping',
          enabled: true,
          icon: 'truck',
          title: 'Free Shipping',
          description: 'On orders over $50',
        },
        {
          id: 'secure',
          enabled: true,
          icon: 'shield',
          title: 'Secure Payment',
          description: '100% secure checkout',
        },
        {
          id: 'support',
          enabled: true,
          icon: 'clock',
          title: '24/7 Support',
          description: 'Always here to help',
        },
        {
          id: 'returns',
          enabled: true,
          icon: 'refresh',
          title: 'Easy Returns',
          description: '30-day return policy',
        },
      ],
    },
    footer: {
      showDescription: true,
      showContact: true,
      showSocialLinks: true,
      customLinkGroups: [],
      showPoweredBy: true,
    },
    newsletter: {
      enabled: true,
      title: 'Subscribe to our Newsletter',
      subtitle: 'Get the latest updates and exclusive offers',
      placeholder: 'Enter your email',
      buttonText: 'Subscribe',
      successMessage: 'Thank you for subscribing!',
    },
    testimonials: {
      enabled: true,
      title: 'What Our Customers Say',
      subtitle: 'Real reviews from real customers',
      testimonials: [],
      displayStyle: 'carousel',
      autoplay: true,
    },
    brands: {
      enabled: false,
      brands: [],
      grayscale: true,
      autoplay: true,
    },
  };
}

// ============================================================================
// ECOMMERCE TEMPLATES
// ============================================================================

const mensFashionModern: Partial<StoreTemplate> = {
  name: "Men's Modern Fashion",
  slug: 'mens-modern-fashion',
  description: 'Clean and modern template for men\'s clothing stores with bold typography and sleek product displays',
  shortDescription: 'Modern menswear store template',
  tags: ['fashion', 'men', 'modern', 'clothing', 'apparel'],
  features: [
    { id: 'lookbook', name: 'Lookbook Gallery', description: 'Showcase outfit combinations' },
    { id: 'size-guide', name: 'Size Guide', description: 'Built-in size guide integration' },
    { id: 'collection', name: 'Collections', description: 'Seasonal collection highlights' },
  ],
  colorSchemes: [
    { id: 'navy', name: 'Navy Blue', primary: '#1E3A5F', secondary: '#3B82F6', accent: '#F59E0B', background: '#FFFFFF' },
    { id: 'charcoal', name: 'Charcoal', primary: '#374151', secondary: '#6B7280', accent: '#10B981', background: '#F9FAFB' },
    { id: 'black', name: 'Classic Black', primary: '#111827', secondary: '#4B5563', accent: '#DC2626', background: '#FFFFFF' },
  ],
  storefrontConfig: createBaseConfig({
    templateId: 'modern',
    primaryColor: '#1E3A5F',
    secondaryColor: '#3B82F6',
    accentColor: '#F59E0B',
    heroTitle: 'Elevate Your Style',
    heroSubtitle: 'Premium menswear for the modern gentleman',
    heroStyle: 'split',
    backgroundGradient: 'from-slate-900 via-slate-800 to-slate-900',
  }),
  sampleProducts: [
    { name: 'Classic Oxford Shirt', price: 79.99, image: '/templates/mens/oxford-shirt.jpg' },
    { name: 'Slim Fit Chinos', price: 89.99, image: '/templates/mens/chinos.jpg' },
    { name: 'Leather Belt', price: 49.99, image: '/templates/mens/belt.jpg' },
    { name: 'Casual Blazer', price: 199.99, image: '/templates/mens/blazer.jpg' },
  ],
  isPremium: false,
  price: 0,
  isActive: true,
  isFeatured: true,
  sortOrder: 1,
};

// ============================================================================
// AURA MINIMALIST TEMPLATE (Women's Fashion)
// ============================================================================

const auraMinimalist: Partial<StoreTemplate> = {
  name: 'Aura Minimalist',
  slug: 'aura-minimalist',
  description: 'Clean and contemporary women\'s fashion template with minimalist aesthetics, full-screen hero imagery, and elegant product displays perfect for modern boutiques',
  shortDescription: 'Contemporary minimalist boutique',
  thumbnailUrl: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&h=600&fit=crop',
  demoUrl: 'https://aura-minimalist-demo.vercel.app',
  tags: ['fashion', 'women', 'minimalist', 'modern', 'clean', 'boutique', 'contemporary'],
  features: [
    { id: 'full-hero', name: 'Full-Screen Hero', description: 'Impactful full-height hero with gradient overlay' },
    { id: 'minimal-cards', name: 'Minimal Product Cards', description: 'Clean, uncluttered product displays' },
    { id: 'elegant-nav', name: 'Elegant Navigation', description: 'Fixed top navigation with uppercase tracking' },
    { id: 'lookbook', name: 'Style Lookbook', description: 'Create stunning outfit galleries' },
    { id: 'wishlist', name: 'Wishlist', description: 'Let customers save favorites' },
  ],
  colorSchemes: [
    { id: 'classic-bw', name: 'Classic B&W', primary: '#000000', secondary: '#666666', accent: '#D4AF37', background: '#FFFFFF' },
    { id: 'navy-gold', name: 'Navy & Gold', primary: '#1E3A5F', secondary: '#3B82F6', accent: '#F59E0B', background: '#FFFFFF' },
    { id: 'rose-blush', name: 'Rose Blush', primary: '#9D174D', secondary: '#F472B6', accent: '#FCD34D', background: '#FDF2F8' },
    { id: 'sage-cream', name: 'Sage & Cream', primary: '#4D7C0F', secondary: '#84CC16', accent: '#D4AF37', background: '#F7FEE7' },
  ],
  storefrontConfig: {
    version: 1,
    theme: {
      templateId: 'minimal',
      colors: {
        primary: '#000000',
        secondary: '#666666',
        accent: '#D4AF37',
        background: '#FFFFFF',
        foreground: '#111827',
        muted: '#F3F4F6',
      },
      typography: {
        fontFamily: 'geist',
        baseFontSize: 16,
        headingScale: 1.2,
      },
      layout: 'full-width',
      borderRadius: 'sm',
    },
    hero: {
      enabled: true,
      style: 'image',
      title: 'NEW COLLECTION',
      subtitle: 'Discover contemporary fashion pieces crafted for the modern wardrobe',
      backgroundImage: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=1920&h=1080&fit=crop',
      backgroundGradient: 'from-black/40 via-black/20 to-transparent',
      overlayOpacity: 40,
      alignment: 'center',
      minHeight: 'xl',
      primaryCTA: {
        text: 'SHOP NOW',
        link: '/products',
        variant: 'primary',
      },
      secondaryCTA: {
        text: 'VIEW ALL PRODUCTS',
        link: '/categories',
        variant: 'outline',
      },
    },
    featuredProducts: {
      enabled: true,
      title: 'Featured Collection',
      subtitle: 'Carefully curated pieces that define modern elegance',
      showViewAll: true,
      productsCount: 4,
      cardStyle: 'minimal',
      columns: {
        mobile: 2,
        tablet: 2,
        desktop: 4,
      },
    },
    categories: {
      enabled: true,
      title: 'Shop by Category',
      subtitle: 'Find what you need',
      showViewAll: true,
      maxCategories: 4,
      displayStyle: 'grid',
    },
    discountBanners: [],
    trustBadges: {
      enabled: true,
      badges: [
        {
          id: 'shipping',
          enabled: true,
          icon: 'truck',
          title: 'Free Shipping',
          description: 'On orders over $50',
        },
        {
          id: 'secure',
          enabled: true,
          icon: 'shield',
          title: 'Secure Payment',
          description: '100% secure checkout',
        },
        {
          id: 'support',
          enabled: true,
          icon: 'clock',
          title: '24/7 Support',
          description: 'Always here to help',
        },
        {
          id: 'returns',
          enabled: true,
          icon: 'refresh',
          title: 'Easy Returns',
          description: '30-day return policy',
        },
      ],
    },
    footer: {
      showDescription: true,
      showContact: true,
      showSocialLinks: true,
      customLinkGroups: [],
      showPoweredBy: false,
    },
    newsletter: {
      enabled: true,
      title: 'Subscribe to our Newsletter',
      subtitle: 'Get the latest updates and exclusive offers',
      placeholder: 'Enter your email',
      buttonText: 'Subscribe',
      successMessage: 'Thank you for subscribing!',
    },
    testimonials: {
      enabled: true,
      title: 'What Our Customers Say',
      subtitle: 'Real reviews from real customers',
      testimonials: [],
      displayStyle: 'carousel',
      autoplay: true,
    },
    brands: {
      enabled: false,
      brands: [],
      grayscale: true,
      autoplay: true,
    },
  },
  sampleProducts: [
    { name: 'Essential Cotton Tee', price: 45, image: '/templates/aura/cotton-tee.jpg' },
    { name: 'Leather Biker Jacket', price: 320, image: '/templates/aura/biker-jacket.jpg' },
    { name: 'Classic Denim Jeans', price: 95, image: '/templates/aura/denim-jeans.jpg' },
    { name: 'Oversized Hoodie', price: 85, image: '/templates/aura/hoodie.jpg' },
    { name: 'Wool Blend Coat', price: 280, image: '/templates/aura/wool-coat.jpg' },
    { name: 'Merino Turtleneck', price: 120, image: '/templates/aura/turtleneck.jpg' },
  ],
  isPremium: false,
  price: 0,
  isActive: true,
  isFeatured: true,
  sortOrder: 2,
};

const dapperDivine: Partial<StoreTemplate> = {
  name: 'Dapper Divine',
  slug: 'dapper-divine',
  description: 'Sophisticated and luxurious men\'s fashion template with premium aesthetics, elegant typography, and refined product displays perfect for high-end menswear boutiques',
  shortDescription: 'Luxury menswear template',
  thumbnailUrl: 'https://images.unsplash.com/photo-1490578474895-699cd4e2cf59?w=800&h=600&fit=crop',
  demoUrl: 'https://dapper-divine-demo.vercel.app',
  tags: ['fashion', 'men', 'luxury', 'premium', 'elegant', 'boutique'],
  features: [
    { id: 'premium-hero', name: 'Premium Hero Section', description: 'Elegant full-width hero with sophisticated animations' },
    { id: 'lookbook', name: 'Luxury Lookbook', description: 'Curated outfit collections and style guides' },
    { id: 'size-guide', name: 'Advanced Size Guide', description: 'Interactive size guide with fit recommendations' },
    { id: 'collection', name: 'Seasonal Collections', description: 'Showcase seasonal and limited edition items' },
    { id: 'personalization', name: 'Style Recommendations', description: 'AI-powered style suggestions' },
    { id: 'vip', name: 'VIP Experience', description: 'Exclusive access for premium members' },
  ],
  colorSchemes: [
    { id: 'midnight', name: 'Midnight Black', primary: '#0A0A0A', secondary: '#1C1C1C', accent: '#D4AF37', background: '#FFFFFF' },
    { id: 'navy-gold', name: 'Navy & Gold', primary: '#1A2B47', secondary: '#2C4A7C', accent: '#C5A572', background: '#F5F5F5' },
    { id: 'charcoal-bronze', name: 'Charcoal Bronze', primary: '#2D2D2D', secondary: '#4A4A4A', accent: '#B87333', background: '#FAF9F7' },
    { id: 'burgundy', name: 'Burgundy Luxury', primary: '#5C0F17', secondary: '#8B1E3F', accent: '#E0C097', background: '#FEFEFE' },
  ],
  storefrontConfig: {
    version: 1,
    theme: {
      templateId: 'elegant',
      colors: {
        primary: '#0A0A0A',
        secondary: '#D4AF37',
        accent: '#D4AF37',
        background: '#FAFAFA',
        foreground: '#0A0A0A',
        muted: '#F5F5F5',
      },
      typography: {
        fontFamily: 'playfair',
        baseFontSize: 16,
        headingScale: 1.333,
      },
      layout: 'full-width',
      borderRadius: 'sm',
    },
    hero: {
      enabled: true,
      style: 'image',
      title: 'Dapper Divine',
      subtitle: 'Where Sophistication Meets Style',
      backgroundImage: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=1920&h=1080&fit=crop',
      backgroundGradient: 'from-zinc-900 via-neutral-900 to-black',
      overlayOpacity: 0.6,
      alignment: 'center',
      minHeight: 'xl',
      primaryCTA: {
        text: 'Explore Collection',
        link: '/products',
        variant: 'primary',
      },
      secondaryCTA: {
        text: 'View Lookbook',
        link: '/lookbook',
        variant: 'outline',
      },
    },
    featuredProducts: {
      enabled: true,
      title: 'Curated Selection',
      subtitle: 'Handpicked pieces for the distinguished gentleman',
      showViewAll: true,
      productsCount: 8,
      cardStyle: 'minimal',
      columns: {
        mobile: 1,
        tablet: 2,
        desktop: 4,
      },
    },
    categories: {
      enabled: true,
      title: 'Shop by Collection',
      subtitle: 'Discover our refined categories',
      showViewAll: true,
      maxCategories: 6,
      displayStyle: 'grid',
    },
    discountBanners: [],
    trustBadges: {
      enabled: true,
      badges: [
        {
          id: 'shipping',
          enabled: true,
          icon: 'truck',
          title: 'Complimentary Shipping',
          description: 'On orders over $200',
        },
        {
          id: 'secure',
          enabled: true,
          icon: 'shield',
          title: 'Secure Payment',
          description: 'Encrypted checkout',
        },
        {
          id: 'support',
          enabled: true,
          icon: 'clock',
          title: 'Personal Styling',
          description: 'Expert assistance',
        },
        {
          id: 'returns',
          enabled: true,
          icon: 'refresh',
          title: 'Easy Returns',
          description: '30-day return policy',
        },
      ],
    },
    footer: {
      showDescription: true,
      showContact: true,
      showSocialLinks: true,
      customLinkGroups: [],
      showPoweredBy: false,
    },
    newsletter: {
      enabled: true,
      title: 'Join the Elite',
      subtitle: 'Be the first to access exclusive collections and VIP events',
      placeholder: 'Your email address',
      buttonText: 'Subscribe',
      successMessage: 'Welcome to the Dapper Divine family',
    },
    testimonials: {
      enabled: true,
      title: 'What Our Clients Say',
      subtitle: 'Experiences from distinguished gentlemen',
      testimonials: [],
      displayStyle: 'carousel',
      autoplay: true,
    },
    brands: {
      enabled: false,
      brands: [],
      grayscale: true,
      autoplay: true,
    },
  },
  sampleProducts: [
    { name: 'Premium Wool Suit', price: 899.99, image: '/templates/dapper/wool-suit.jpg' },
    { name: 'Italian Leather Shoes', price: 349.99, image: '/templates/dapper/leather-shoes.jpg' },
    { name: 'Silk Tie Collection', price: 119.99, image: '/templates/dapper/silk-tie.jpg' },
    { name: 'Cashmere Overcoat', price: 1299.99, image: '/templates/dapper/cashmere-coat.jpg' },
    { name: 'Swiss Watch', price: 2499.99, image: '/templates/dapper/swiss-watch.jpg' },
    { name: 'Leather Briefcase', price: 499.99, image: '/templates/dapper/briefcase.jpg' },
  ],
  isPremium: false,
  price: 0,
  isActive: true,
  isFeatured: true,
  sortOrder: 2,
};

const womensFashionBoutique: Partial<StoreTemplate> = {
  name: "Women's Boutique",
  slug: 'womens-boutique',
  description: 'Elegant and sophisticated template for women\'s fashion boutiques with beautiful product galleries',
  shortDescription: 'Elegant women\'s fashion template',
  tags: ['fashion', 'women', 'boutique', 'elegant', 'clothing'],
  features: [
    { id: 'lookbook', name: 'Style Lookbook', description: 'Create stunning outfit galleries' },
    { id: 'wishlist', name: 'Wishlist', description: 'Let customers save favorites' },
    { id: 'instagram', name: 'Instagram Feed', description: 'Showcase social content' },
  ],
  colorSchemes: [
    { id: 'rose', name: 'Rose Gold', primary: '#BE185D', secondary: '#F472B6', accent: '#FCD34D', background: '#FDF2F8' },
    { id: 'nude', name: 'Nude Palette', primary: '#9D4B4B', secondary: '#D4A373', accent: '#E7C6A5', background: '#FEFAE0' },
    { id: 'monochrome', name: 'Monochrome', primary: '#1F2937', secondary: '#6B7280', accent: '#F59E0B', background: '#FFFFFF' },
  ],
  storefrontConfig: createBaseConfig({
    templateId: 'boutique',
    primaryColor: '#BE185D',
    secondaryColor: '#F472B6',
    accentColor: '#FCD34D',
    heroTitle: 'Discover Your Style',
    heroSubtitle: 'Curated fashion for the modern woman',
    heroStyle: 'image',
    backgroundGradient: 'from-pink-50 via-rose-50 to-amber-50',
  }),
  isPremium: false,
  price: 0,
  isActive: true,
  isFeatured: true,
  sortOrder: 1,
};

const electronicsStore: Partial<StoreTemplate> = {
  name: 'Tech Store Pro',
  slug: 'tech-store-pro',
  description: 'Modern electronics store template with product comparison, specs display, and tech-focused design',
  shortDescription: 'Professional electronics store',
  tags: ['electronics', 'tech', 'gadgets', 'modern', 'products'],
  features: [
    { id: 'compare', name: 'Product Compare', description: 'Side-by-side product comparison' },
    { id: 'specs', name: 'Tech Specs', description: 'Detailed specification tables' },
    { id: 'reviews', name: 'Expert Reviews', description: 'Built-in review system' },
  ],
  colorSchemes: [
    { id: 'dark', name: 'Dark Mode', primary: '#3B82F6', secondary: '#8B5CF6', accent: '#10B981', background: '#0F172A' },
    { id: 'light', name: 'Light Clean', primary: '#2563EB', secondary: '#7C3AED', accent: '#F59E0B', background: '#FFFFFF' },
    { id: 'cyber', name: 'Cyber', primary: '#06B6D4', secondary: '#8B5CF6', accent: '#F43F5E', background: '#1E1B4B' },
  ],
  storefrontConfig: createBaseConfig({
    templateId: 'bold',
    primaryColor: '#3B82F6',
    secondaryColor: '#8B5CF6',
    accentColor: '#10B981',
    heroTitle: 'Next-Gen Technology',
    heroSubtitle: 'Discover the latest gadgets and electronics',
    heroStyle: 'gradient',
    backgroundGradient: 'from-slate-900 via-blue-900 to-slate-900',
  }),
  isPremium: false,
  price: 0,
  isActive: true,
  isFeatured: true,
  sortOrder: 1,
};

const genericStore: Partial<StoreTemplate> = {
  name: 'Universal Store',
  slug: 'universal-store',
  description: 'Versatile multi-purpose template suitable for any type of product store',
  shortDescription: 'Multi-purpose store template',
  tags: ['general', 'versatile', 'clean', 'products', 'flexible'],
  features: [
    { id: 'flexible', name: 'Flexible Layout', description: 'Adapts to any product type' },
    { id: 'search', name: 'Smart Search', description: 'Advanced product search' },
    { id: 'filters', name: 'Product Filters', description: 'Multiple filter options' },
  ],
  colorSchemes: [
    { id: 'blue', name: 'Professional Blue', primary: '#2563EB', secondary: '#10B981', accent: '#F59E0B', background: '#FFFFFF' },
    { id: 'green', name: 'Fresh Green', primary: '#059669', secondary: '#0891B2', accent: '#D97706', background: '#F0FDF4' },
    { id: 'purple', name: 'Creative Purple', primary: '#7C3AED', secondary: '#EC4899', accent: '#F59E0B', background: '#FAF5FF' },
  ],
  storefrontConfig: createBaseConfig({
    templateId: 'modern',
    primaryColor: '#2563EB',
    secondaryColor: '#10B981',
    accentColor: '#F59E0B',
    heroTitle: 'Welcome to Our Store',
    heroSubtitle: 'Quality products at great prices',
    heroStyle: 'gradient',
    backgroundGradient: 'from-blue-50 via-indigo-50 to-purple-50',
  }),
  isPremium: false,
  price: 0,
  isActive: true,
  isFeatured: false,
  sortOrder: 1,
};

// ============================================================================
// FOOD & RESTAURANT TEMPLATES
// ============================================================================

const restaurantTemplate: Partial<StoreTemplate> = {
  name: 'Gourmet Restaurant',
  slug: 'gourmet-restaurant',
  description: 'Elegant restaurant template with menu display, reservation system, and beautiful food photography',
  shortDescription: 'Elegant dining experience',
  tags: ['restaurant', 'food', 'dining', 'menu', 'elegant'],
  features: [
    { id: 'menu', name: 'Digital Menu', description: 'Beautiful menu display with categories' },
    { id: 'reservation', name: 'Reservations', description: 'Table booking integration' },
    { id: 'gallery', name: 'Food Gallery', description: 'Stunning food photography showcase' },
  ],
  colorSchemes: [
    { id: 'warm', name: 'Warm & Cozy', primary: '#92400E', secondary: '#D97706', accent: '#10B981', background: '#FFFBEB' },
    { id: 'dark', name: 'Fine Dining', primary: '#1F2937', secondary: '#B45309', accent: '#059669', background: '#1F2937' },
    { id: 'fresh', name: 'Fresh & Modern', primary: '#059669', secondary: '#0891B2', accent: '#F59E0B', background: '#ECFDF5' },
  ],
  storefrontConfig: createBaseConfig({
    templateId: 'elegant',
    primaryColor: '#92400E',
    secondaryColor: '#D97706',
    accentColor: '#10B981',
    heroTitle: 'A Culinary Experience',
    heroSubtitle: 'Fine dining crafted with passion',
    heroStyle: 'image',
    backgroundGradient: 'from-amber-900 via-orange-900 to-amber-900',
  }),
  isPremium: false,
  price: 0,
  isActive: true,
  isFeatured: true,
  sortOrder: 1,
};

const cafeTemplate: Partial<StoreTemplate> = {
  name: 'Cozy Cafe',
  slug: 'cozy-cafe',
  description: 'Warm and inviting template for coffee shops, bakeries, and casual eateries',
  shortDescription: 'Warm cafe atmosphere',
  tags: ['cafe', 'coffee', 'bakery', 'cozy', 'casual'],
  features: [
    { id: 'menu', name: 'Menu Board', description: 'Digital menu board style display' },
    { id: 'specials', name: 'Daily Specials', description: 'Highlight rotating specials' },
    { id: 'loyalty', name: 'Loyalty Program', description: 'Customer rewards integration' },
  ],
  colorSchemes: [
    { id: 'coffee', name: 'Coffee Brown', primary: '#78350F', secondary: '#A16207', accent: '#15803D', background: '#FEF3C7' },
    { id: 'mint', name: 'Fresh Mint', primary: '#047857', secondary: '#059669', accent: '#D97706', background: '#ECFDF5' },
    { id: 'berry', name: 'Berry Delight', primary: '#9D174D', secondary: '#BE185D', accent: '#F59E0B', background: '#FDF2F8' },
  ],
  storefrontConfig: createBaseConfig({
    templateId: 'classic',
    primaryColor: '#78350F',
    secondaryColor: '#A16207',
    accentColor: '#15803D',
    heroTitle: 'Your Daily Brew',
    heroSubtitle: 'Fresh coffee and homemade treats',
    heroStyle: 'split',
    backgroundGradient: 'from-amber-50 via-orange-50 to-yellow-50',
  }),
  isPremium: false,
  price: 0,
  isActive: true,
  isFeatured: false,
  sortOrder: 1,
};

// ============================================================================
// SERVICES TEMPLATES
// ============================================================================

const salonSpaTemplate: Partial<StoreTemplate> = {
  name: 'Luxury Spa & Salon',
  slug: 'luxury-spa-salon',
  description: 'Relaxing and elegant template for spas, salons, and wellness centers',
  shortDescription: 'Relaxation & beauty',
  tags: ['salon', 'spa', 'beauty', 'wellness', 'luxury'],
  features: [
    { id: 'booking', name: 'Appointment Booking', description: 'Online booking calendar' },
    { id: 'services', name: 'Service Menu', description: 'Detailed service listings' },
    { id: 'team', name: 'Team Profiles', description: 'Stylist and therapist profiles' },
  ],
  colorSchemes: [
    { id: 'lavender', name: 'Lavender Dreams', primary: '#7C3AED', secondary: '#A78BFA', accent: '#F472B6', background: '#FAF5FF' },
    { id: 'gold', name: 'Gold Luxe', primary: '#B45309', secondary: '#D97706', accent: '#059669', background: '#FFFBEB' },
    { id: 'sage', name: 'Sage Serenity', primary: '#166534', secondary: '#15803D', accent: '#D97706', background: '#F0FDF4' },
  ],
  storefrontConfig: createBaseConfig({
    templateId: 'elegant',
    primaryColor: '#7C3AED',
    secondaryColor: '#A78BFA',
    accentColor: '#F472B6',
    heroTitle: 'Relax. Refresh. Renew.',
    heroSubtitle: 'Experience luxury wellness and beauty',
    heroStyle: 'image',
    backgroundGradient: 'from-purple-50 via-pink-50 to-rose-50',
  }),
  isPremium: false,
  price: 0,
  isActive: true,
  isFeatured: true,
  sortOrder: 1,
};

const fitnessTemplate: Partial<StoreTemplate> = {
  name: 'Power Fitness',
  slug: 'power-fitness',
  description: 'High-energy template for gyms, fitness studios, and personal trainers',
  shortDescription: 'High-energy fitness',
  tags: ['fitness', 'gym', 'workout', 'training', 'health'],
  features: [
    { id: 'classes', name: 'Class Schedule', description: 'Interactive class timetable' },
    { id: 'trainers', name: 'Trainer Profiles', description: 'Showcase your team' },
    { id: 'membership', name: 'Membership Plans', description: 'Pricing table integration' },
  ],
  colorSchemes: [
    { id: 'energy', name: 'Energy Red', primary: '#DC2626', secondary: '#F97316', accent: '#FACC15', background: '#18181B' },
    { id: 'power', name: 'Power Blue', primary: '#2563EB', secondary: '#06B6D4', accent: '#10B981', background: '#0F172A' },
    { id: 'nature', name: 'Natural Green', primary: '#16A34A', secondary: '#22C55E', accent: '#F59E0B', background: '#FFFFFF' },
  ],
  storefrontConfig: createBaseConfig({
    templateId: 'bold',
    primaryColor: '#DC2626',
    secondaryColor: '#F97316',
    accentColor: '#FACC15',
    heroTitle: 'Transform Your Body',
    heroSubtitle: 'Join the fitness revolution today',
    heroStyle: 'video',
    backgroundGradient: 'from-red-900 via-orange-900 to-yellow-900',
  }),
  isPremium: false,
  price: 0,
  isActive: true,
  isFeatured: false,
  sortOrder: 1,
};

// ============================================================================
// PORTFOLIO TEMPLATES
// ============================================================================

const photographyTemplate: Partial<StoreTemplate> = {
  name: 'Photo Portfolio',
  slug: 'photo-portfolio',
  description: 'Minimal and elegant template that lets your photography shine',
  shortDescription: 'Showcase your photography',
  tags: ['photography', 'portfolio', 'minimal', 'gallery', 'creative'],
  features: [
    { id: 'gallery', name: 'Masonry Gallery', description: 'Beautiful image layouts' },
    { id: 'lightbox', name: 'Lightbox View', description: 'Full-screen image viewing' },
    { id: 'categories', name: 'Photo Categories', description: 'Organize by project or genre' },
  ],
  colorSchemes: [
    { id: 'mono', name: 'Monochrome', primary: '#18181B', secondary: '#71717A', accent: '#FAFAFA', background: '#FFFFFF' },
    { id: 'warm', name: 'Warm Tones', primary: '#451A03', secondary: '#92400E', accent: '#FCD34D', background: '#FFFBEB' },
    { id: 'cool', name: 'Cool Blues', primary: '#1E3A8A', secondary: '#3B82F6', accent: '#06B6D4', background: '#EFF6FF' },
  ],
  storefrontConfig: createBaseConfig({
    templateId: 'minimal',
    primaryColor: '#18181B',
    secondaryColor: '#71717A',
    accentColor: '#FAFAFA',
    heroTitle: 'Capturing Moments',
    heroSubtitle: 'Photography that tells your story',
    heroStyle: 'minimal',
    backgroundGradient: 'from-zinc-50 to-white',
  }),
  isPremium: false,
  price: 0,
  isActive: true,
  isFeatured: true,
  sortOrder: 1,
};

// ============================================================================
// EXPORT ALL TEMPLATES
// ============================================================================

/**
 * All predefined templates organized by subcategory slug
 */
export const predefinedTemplates: Record<string, Partial<StoreTemplate>[]> = {
  'mens-fashion': [mensFashionModern, dapperDivine],
  'womens-fashion': [womensFashionBoutique, auraMinimalist],
  'electronics': [electronicsStore],
  'generic-store': [genericStore],
  'kids-baby': [genericStore], // Use generic as base
  'home-living': [genericStore], // Use generic as base
  'jewelry-accessories': [womensFashionBoutique, auraMinimalist], // Use boutique + aura as base
  'sports-outdoor': [mensFashionModern], // Use men's fashion as base
  'restaurant': [restaurantTemplate],
  'cafe-bakery': [cafeTemplate],
  'food-delivery': [restaurantTemplate], // Use restaurant as base
  'grocery': [genericStore], // Use generic as base
  'salon-spa': [salonSpaTemplate],
  'consulting': [genericStore], // Use generic as base
  'healthcare': [salonSpaTemplate], // Use spa as base
  'fitness': [fitnessTemplate],
  'education': [genericStore], // Use generic as base
  'photography': [photographyTemplate],
  'art-design': [photographyTemplate], // Use photography as base
  'personal-brand': [photographyTemplate], // Use photography as base
  'personal-blog': [photographyTemplate], // Use photography as base
  'magazine': [genericStore], // Use generic as base
  'news': [genericStore], // Use generic as base
  'event': [salonSpaTemplate], // Use spa/event style
  'nonprofit': [genericStore], // Use generic as base
  'landing-page': [genericStore], // Use generic as base
};

/**
 * Get templates for a specific subcategory
 */
export function getTemplatesForSubcategory(subcategorySlug: string): Partial<StoreTemplate>[] {
  return predefinedTemplates[subcategorySlug] || [genericStore];
}

/**
 * Get a specific template by slug
 */
export function getTemplateBySlug(slug: string): Partial<StoreTemplate> | undefined {
  for (const templates of Object.values(predefinedTemplates)) {
    const found = templates.find(t => t.slug === slug);
    if (found) return found;
  }
  return undefined;
}
