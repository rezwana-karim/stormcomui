/**
 * Template Seeder Script
 * Seeds template categories, subcategories, and templates into the database
 * Run: npx ts-node prisma/seed-templates.ts
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Dapper Divine Storefront Configuration
const dapperDivineConfig = {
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
    backgroundImage: 'https://images.unsplash.com/photo-1490578474895-699cd4e2cf59?w=1920&h=1080&fit=crop',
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
};

async function main() {
  console.log('🎨 Seeding Website Builder Templates...\n');

  // Clean existing templates
  console.log('🧹 Cleaning existing template data...');
  await prisma.storeTemplateUsage.deleteMany();
  await prisma.storeTemplate.deleteMany();
  await prisma.templateSubcategory.deleteMany();
  await prisma.templateCategory.deleteMany();

  // ============================================================================
  // TEMPLATE CATEGORIES
  // ============================================================================
  console.log('\n📁 Creating template categories...');

  const ecommerceCategory = await prisma.templateCategory.create({
    data: {
      name: 'E-commerce',
      slug: 'ecommerce',
      description: 'Online store templates for selling products',
      icon: 'shopping-cart',
      sortOrder: 1,
      isActive: true,
    },
  });
  console.log(`  ✅ Created category: ${ecommerceCategory.name}`);

  const foodCategory = await prisma.templateCategory.create({
    data: {
      name: 'Food & Restaurant',
      slug: 'food-restaurant',
      description: 'Templates for restaurants, cafes, and food delivery',
      icon: 'utensils',
      sortOrder: 2,
      isActive: true,
    },
  });
  console.log(`  ✅ Created category: ${foodCategory.name}`);

  const servicesCategory = await prisma.templateCategory.create({
    data: {
      name: 'Services',
      slug: 'services',
      description: 'Templates for service-based businesses',
      icon: 'briefcase',
      sortOrder: 3,
      isActive: true,
    },
  });
  console.log(`  ✅ Created category: ${servicesCategory.name}`);

  const portfolioCategory = await prisma.templateCategory.create({
    data: {
      name: 'Portfolio',
      slug: 'portfolio',
      description: 'Templates for showcasing creative work',
      icon: 'palette',
      sortOrder: 4,
      isActive: true,
    },
  });
  console.log(`  ✅ Created category: ${portfolioCategory.name}`);

  // ============================================================================
  // E-COMMERCE SUBCATEGORIES
  // ============================================================================
  console.log('\n📂 Creating e-commerce subcategories...');

  const mensFashion = await prisma.templateSubcategory.create({
    data: {
      categoryId: ecommerceCategory.id,
      name: "Men's Fashion",
      slug: 'mens-fashion',
      description: 'Templates for men\'s clothing and accessories stores',
      icon: 'shirt',
      sortOrder: 1,
      isActive: true,
    },
  });
  console.log(`  ✅ Created subcategory: ${mensFashion.name}`);

  const womensFashion = await prisma.templateSubcategory.create({
    data: {
      categoryId: ecommerceCategory.id,
      name: "Women's Fashion",
      slug: 'womens-fashion',
      description: 'Templates for women\'s clothing and accessories stores',
      icon: 'dress',
      sortOrder: 2,
      isActive: true,
    },
  });
  console.log(`  ✅ Created subcategory: ${womensFashion.name}`);

  const electronics = await prisma.templateSubcategory.create({
    data: {
      categoryId: ecommerceCategory.id,
      name: 'Electronics',
      slug: 'electronics',
      description: 'Templates for electronics and gadget stores',
      icon: 'device-laptop',
      sortOrder: 3,
      isActive: true,
    },
  });
  console.log(`  ✅ Created subcategory: ${electronics.name}`);

  const jewelry = await prisma.templateSubcategory.create({
    data: {
      categoryId: ecommerceCategory.id,
      name: 'Jewelry & Accessories',
      slug: 'jewelry-accessories',
      description: 'Templates for jewelry and accessory boutiques',
      icon: 'diamond',
      sortOrder: 4,
      isActive: true,
    },
  });
  console.log(`  ✅ Created subcategory: ${jewelry.name}`);

  // ============================================================================
  // TEMPLATES - DAPPER DIVINE (Men's Fashion)
  // ============================================================================
  console.log('\n🎨 Creating templates...');

  const dapperDivine = await prisma.storeTemplate.create({
    data: {
      subcategoryId: mensFashion.id,
      name: 'Dapper Divine',
      slug: 'dapper-divine',
      description: 'Sophisticated and luxurious men\'s fashion template with premium aesthetics, elegant typography, and refined product displays perfect for high-end menswear boutiques',
      shortDescription: 'Luxury menswear template',
      thumbnailUrl: 'https://images.unsplash.com/photo-1490578474895-699cd4e2cf59?w=800&h=600&fit=crop',
      demoUrl: 'https://dapper-divine-demo.vercel.app',
      storefrontConfig: JSON.stringify(dapperDivineConfig),
      sampleProducts: JSON.stringify([
        { name: 'Premium Wool Suit', price: 899.99, image: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=400' },
        { name: 'Italian Leather Shoes', price: 349.99, image: 'https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?w=400' },
        { name: 'Silk Tie Collection', price: 119.99, image: 'https://images.unsplash.com/photo-1589756823695-278bc923f962?w=400' },
        { name: 'Cashmere Overcoat', price: 1299.99, image: 'https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=400' },
        { name: 'Swiss Watch', price: 2499.99, image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400' },
        { name: 'Leather Briefcase', price: 499.99, image: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=400' },
      ]),
      tags: JSON.stringify(['fashion', 'men', 'luxury', 'premium', 'elegant', 'boutique']),
      features: JSON.stringify([
        { id: 'premium-hero', name: 'Premium Hero Section', description: 'Elegant full-width hero with sophisticated animations' },
        { id: 'lookbook', name: 'Luxury Lookbook', description: 'Curated outfit collections and style guides' },
        { id: 'size-guide', name: 'Advanced Size Guide', description: 'Interactive size guide with fit recommendations' },
        { id: 'collection', name: 'Seasonal Collections', description: 'Showcase seasonal and limited edition items' },
        { id: 'personalization', name: 'Style Recommendations', description: 'AI-powered style suggestions' },
        { id: 'vip', name: 'VIP Experience', description: 'Exclusive access for premium members' },
      ]),
      colorSchemes: JSON.stringify([
        { id: 'midnight', name: 'Midnight Black', primary: '#0A0A0A', secondary: '#1C1C1C', accent: '#D4AF37', background: '#FFFFFF' },
        { id: 'navy-gold', name: 'Navy & Gold', primary: '#1A2B47', secondary: '#2C4A7C', accent: '#C5A572', background: '#F5F5F5' },
        { id: 'charcoal-bronze', name: 'Charcoal Bronze', primary: '#2D2D2D', secondary: '#4A4A4A', accent: '#B87333', background: '#FAF9F7' },
        { id: 'burgundy', name: 'Burgundy Luxury', primary: '#5C0F17', secondary: '#8B1E3F', accent: '#E0C097', background: '#FEFEFE' },
      ]),
      isPremium: false,
      price: 0,
      usageCount: 0,
      rating: 4.9,
      reviewCount: 127,
      isActive: true,
      isFeatured: true,
      sortOrder: 1,
    },
  });
  console.log(`  ✅ Created template: ${dapperDivine.name} (${dapperDivine.slug})`);

  // Men's Modern Fashion Template
  const mensModernFashion = await prisma.storeTemplate.create({
    data: {
      subcategoryId: mensFashion.id,
      name: "Men's Modern Fashion",
      slug: 'mens-modern-fashion',
      description: 'Clean and modern template for men\'s clothing stores with bold typography and sleek product displays',
      shortDescription: 'Modern menswear store template',
      thumbnailUrl: 'https://images.unsplash.com/photo-1617127365659-c47fa864d8bc?w=800&h=600&fit=crop',
      storefrontConfig: JSON.stringify({
        version: 1,
        theme: {
          templateId: 'modern',
          colors: {
            primary: '#1E3A5F',
            secondary: '#3B82F6',
            accent: '#F59E0B',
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
          style: 'split',
          title: 'Elevate Your Style',
          subtitle: 'Premium menswear for the modern gentleman',
          backgroundGradient: 'from-slate-900 via-slate-800 to-slate-900',
          overlayOpacity: 0,
          alignment: 'center',
          minHeight: 'lg',
          primaryCTA: { text: 'Shop Now', link: '/products', variant: 'primary' },
          secondaryCTA: { text: 'Browse Categories', link: '/categories', variant: 'outline' },
        },
        featuredProducts: { enabled: true, title: 'Featured Products', subtitle: 'Hand-picked favorites just for you', showViewAll: true, productsCount: 8, cardStyle: 'standard', columns: { mobile: 1, tablet: 2, desktop: 4 } },
        categories: { enabled: true, title: 'Shop by Category', subtitle: 'Find what you need', showViewAll: true, maxCategories: 6, displayStyle: 'grid' },
        discountBanners: [],
        trustBadges: { enabled: true, badges: [] },
        footer: { showDescription: true, showContact: true, showSocialLinks: true, customLinkGroups: [], showPoweredBy: true },
        newsletter: { enabled: true, title: 'Subscribe to our Newsletter', subtitle: 'Get the latest updates', placeholder: 'Enter your email', buttonText: 'Subscribe', successMessage: 'Thank you!' },
        testimonials: { enabled: false, testimonials: [], displayStyle: 'carousel', autoplay: true },
        brands: { enabled: false, brands: [], grayscale: true, autoplay: true },
      }),
      tags: JSON.stringify(['fashion', 'men', 'modern', 'clothing', 'apparel']),
      features: JSON.stringify([
        { id: 'lookbook', name: 'Lookbook Gallery', description: 'Showcase outfit combinations' },
        { id: 'size-guide', name: 'Size Guide', description: 'Built-in size guide integration' },
        { id: 'collection', name: 'Collections', description: 'Seasonal collection highlights' },
      ]),
      colorSchemes: JSON.stringify([
        { id: 'navy', name: 'Navy Blue', primary: '#1E3A5F', secondary: '#3B82F6', accent: '#F59E0B', background: '#FFFFFF' },
        { id: 'charcoal', name: 'Charcoal', primary: '#374151', secondary: '#6B7280', accent: '#10B981', background: '#F9FAFB' },
        { id: 'black', name: 'Classic Black', primary: '#111827', secondary: '#4B5563', accent: '#DC2626', background: '#FFFFFF' },
      ]),
      isPremium: false,
      price: 0,
      usageCount: 0,
      rating: 4.7,
      reviewCount: 89,
      isActive: true,
      isFeatured: true,
      sortOrder: 2,
    },
  });
  console.log(`  ✅ Created template: ${mensModernFashion.name}`);

  // Women's Boutique Template
  const womensBoutique = await prisma.storeTemplate.create({
    data: {
      subcategoryId: womensFashion.id,
      name: "Women's Boutique",
      slug: 'womens-boutique',
      description: 'Elegant and sophisticated template for women\'s fashion boutiques with beautiful product galleries',
      shortDescription: 'Elegant women\'s fashion template',
      thumbnailUrl: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800&h=600&fit=crop',
      storefrontConfig: JSON.stringify({
        version: 1,
        theme: {
          templateId: 'boutique',
          colors: {
            primary: '#BE185D',
            secondary: '#F472B6',
            accent: '#FCD34D',
            background: '#FDF2F8',
            foreground: '#111827',
            muted: '#FCE7F3',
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
          style: 'image',
          title: 'Discover Your Style',
          subtitle: 'Curated fashion for the modern woman',
          backgroundGradient: 'from-pink-50 via-rose-50 to-amber-50',
          overlayOpacity: 0.3,
          alignment: 'center',
          minHeight: 'lg',
          primaryCTA: { text: 'Shop Collection', link: '/products', variant: 'primary' },
          secondaryCTA: { text: 'View Lookbook', link: '/lookbook', variant: 'outline' },
        },
        featuredProducts: { enabled: true, title: 'New Arrivals', subtitle: 'Fresh styles just for you', showViewAll: true, productsCount: 8, cardStyle: 'standard', columns: { mobile: 1, tablet: 2, desktop: 4 } },
        categories: { enabled: true, title: 'Shop by Category', subtitle: 'Find your perfect style', showViewAll: true, maxCategories: 6, displayStyle: 'grid' },
        discountBanners: [],
        trustBadges: { enabled: true, badges: [] },
        footer: { showDescription: true, showContact: true, showSocialLinks: true, customLinkGroups: [], showPoweredBy: true },
        newsletter: { enabled: true, title: 'Join Our Style Club', subtitle: 'Get exclusive offers and style tips', placeholder: 'Your email', buttonText: 'Join Now', successMessage: 'Welcome to the club!' },
        testimonials: { enabled: true, testimonials: [], displayStyle: 'carousel', autoplay: true },
        brands: { enabled: false, brands: [], grayscale: true, autoplay: true },
      }),
      tags: JSON.stringify(['fashion', 'women', 'boutique', 'elegant', 'clothing']),
      features: JSON.stringify([
        { id: 'lookbook', name: 'Style Lookbook', description: 'Create stunning outfit galleries' },
        { id: 'wishlist', name: 'Wishlist', description: 'Let customers save favorites' },
        { id: 'instagram', name: 'Instagram Feed', description: 'Showcase social content' },
      ]),
      colorSchemes: JSON.stringify([
        { id: 'rose', name: 'Rose Gold', primary: '#BE185D', secondary: '#F472B6', accent: '#FCD34D', background: '#FDF2F8' },
        { id: 'nude', name: 'Nude Palette', primary: '#9D4B4B', secondary: '#D4A373', accent: '#E7C6A5', background: '#FEFAE0' },
        { id: 'monochrome', name: 'Monochrome', primary: '#1F2937', secondary: '#6B7280', accent: '#F59E0B', background: '#FFFFFF' },
      ]),
      isPremium: false,
      price: 0,
      usageCount: 0,
      rating: 4.8,
      reviewCount: 156,
      isActive: true,
      isFeatured: true,
      sortOrder: 1,
    },
  });
  console.log(`  ✅ Created template: ${womensBoutique.name}`);

  // Aura Minimalist Template (Women's Fashion)
  const auraMinimalist = await prisma.storeTemplate.create({
    data: {
      subcategoryId: womensFashion.id,
      name: 'Aura Minimalist',
      slug: 'aura-minimalist',
      description: 'Clean and contemporary women\'s fashion template with minimalist aesthetics, full-screen hero imagery, and elegant product displays perfect for modern boutiques',
      shortDescription: 'Contemporary minimalist boutique',
      thumbnailUrl: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&h=600&fit=crop',
      demoUrl: 'https://aura-minimalist-demo.vercel.app',
      storefrontConfig: JSON.stringify({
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
          backgroundImage: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1920&h=1080&fit=crop',
          backgroundGradient: 'from-black/40 via-black/20 to-transparent',
          overlayOpacity: 40,
          alignment: 'center',
          minHeight: 'xl',
          primaryCTA: { text: 'SHOP NOW', link: '/products', variant: 'primary' },
          secondaryCTA: { text: 'VIEW ALL PRODUCTS', link: '/categories', variant: 'outline' },
        },
        featuredProducts: { 
          enabled: true, 
          title: 'Featured Collection', 
          subtitle: 'Carefully curated pieces that define modern elegance', 
          showViewAll: true, 
          productsCount: 4, 
          cardStyle: 'minimal', 
          columns: { mobile: 2, tablet: 2, desktop: 4 } 
        },
        categories: { 
          enabled: true, 
          title: 'Shop by Category', 
          subtitle: 'Find what you need', 
          showViewAll: true, 
          maxCategories: 4, 
          displayStyle: 'grid' 
        },
        discountBanners: [],
        trustBadges: { 
          enabled: true, 
          badges: [
            { id: 'shipping', enabled: true, icon: 'truck', title: 'Free Shipping', description: 'On orders over $50' },
            { id: 'secure', enabled: true, icon: 'shield', title: 'Secure Payment', description: '100% secure checkout' },
            { id: 'support', enabled: true, icon: 'clock', title: '24/7 Support', description: 'Always here to help' },
            { id: 'returns', enabled: true, icon: 'refresh', title: 'Easy Returns', description: '30-day return policy' },
          ] 
        },
        footer: { showDescription: true, showContact: true, showSocialLinks: true, customLinkGroups: [], showPoweredBy: false },
        newsletter: { 
          enabled: true, 
          title: 'Subscribe to our Newsletter', 
          subtitle: 'Get the latest updates and exclusive offers', 
          placeholder: 'Enter your email', 
          buttonText: 'Subscribe', 
          successMessage: 'Thank you for subscribing!' 
        },
        testimonials: { enabled: true, title: 'What Our Customers Say', subtitle: 'Real reviews from real customers', testimonials: [], displayStyle: 'carousel', autoplay: true },
        brands: { enabled: false, brands: [], grayscale: true, autoplay: true },
      }),
      sampleProducts: JSON.stringify([
        { name: 'Essential Cotton Tee', price: 45, image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400' },
        { name: 'Leather Biker Jacket', price: 320, image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=400' },
        { name: 'Classic Denim Jeans', price: 95, image: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=400' },
        { name: 'Oversized Hoodie', price: 85, image: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=400' },
        { name: 'Wool Blend Coat', price: 280, image: 'https://images.unsplash.com/photo-1539533113208-f6df8cc8b543?w=400' },
        { name: 'Merino Turtleneck', price: 120, image: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=400' },
      ]),
      tags: JSON.stringify(['fashion', 'women', 'minimalist', 'modern', 'clean', 'boutique', 'contemporary']),
      features: JSON.stringify([
        { id: 'full-hero', name: 'Full-Screen Hero', description: 'Impactful full-height hero with gradient overlay' },
        { id: 'minimal-cards', name: 'Minimal Product Cards', description: 'Clean, uncluttered product displays' },
        { id: 'elegant-nav', name: 'Elegant Navigation', description: 'Fixed top navigation with uppercase tracking' },
        { id: 'lookbook', name: 'Style Lookbook', description: 'Create stunning outfit galleries' },
        { id: 'wishlist', name: 'Wishlist', description: 'Let customers save favorites' },
      ]),
      colorSchemes: JSON.stringify([
        { id: 'classic-bw', name: 'Classic B&W', primary: '#000000', secondary: '#666666', accent: '#D4AF37', background: '#FFFFFF' },
        { id: 'navy-gold', name: 'Navy & Gold', primary: '#1E3A5F', secondary: '#3B82F6', accent: '#F59E0B', background: '#FFFFFF' },
        { id: 'rose-blush', name: 'Rose Blush', primary: '#9D174D', secondary: '#F472B6', accent: '#FCD34D', background: '#FDF2F8' },
        { id: 'sage-cream', name: 'Sage & Cream', primary: '#4D7C0F', secondary: '#84CC16', accent: '#D4AF37', background: '#F7FEE7' },
      ]),
      isPremium: false,
      price: 0,
      usageCount: 0,
      rating: 4.9,
      reviewCount: 143,
      isActive: true,
      isFeatured: true,
      sortOrder: 2,
    },
  });
  console.log(`  ✅ Created template: ${auraMinimalist.name} (${auraMinimalist.slug})`);

  // Tech Store Pro Template
  const techStorePro = await prisma.storeTemplate.create({
    data: {
      subcategoryId: electronics.id,
      name: 'Tech Store Pro',
      slug: 'tech-store-pro',
      description: 'Modern electronics store template with product comparison, specs display, and tech-focused design',
      shortDescription: 'Professional electronics store',
      thumbnailUrl: 'https://images.unsplash.com/photo-1468495244123-6c6c332eeece?w=800&h=600&fit=crop',
      storefrontConfig: JSON.stringify({
        version: 1,
        theme: {
          templateId: 'bold',
          colors: {
            primary: '#3B82F6',
            secondary: '#8B5CF6',
            accent: '#10B981',
            background: '#0F172A',
            foreground: '#F8FAFC',
            muted: '#1E293B',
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
          style: 'gradient',
          title: 'Next-Gen Technology',
          subtitle: 'Discover the latest gadgets and electronics',
          backgroundGradient: 'from-slate-900 via-blue-900 to-slate-900',
          overlayOpacity: 0,
          alignment: 'center',
          minHeight: 'lg',
          primaryCTA: { text: 'Shop Now', link: '/products', variant: 'primary' },
          secondaryCTA: { text: 'View Deals', link: '/deals', variant: 'outline' },
        },
        featuredProducts: { enabled: true, title: 'Best Sellers', subtitle: 'Top-rated tech products', showViewAll: true, productsCount: 8, cardStyle: 'standard', columns: { mobile: 1, tablet: 2, desktop: 4 } },
        categories: { enabled: true, title: 'Shop by Category', subtitle: 'Find your tech', showViewAll: true, maxCategories: 6, displayStyle: 'grid' },
        discountBanners: [],
        trustBadges: { enabled: true, badges: [] },
        footer: { showDescription: true, showContact: true, showSocialLinks: true, customLinkGroups: [], showPoweredBy: true },
        newsletter: { enabled: true, title: 'Tech Newsletter', subtitle: 'Get deals and tech news', placeholder: 'Your email', buttonText: 'Subscribe', successMessage: 'Welcome!' },
        testimonials: { enabled: false, testimonials: [], displayStyle: 'carousel', autoplay: true },
        brands: { enabled: true, brands: [], grayscale: true, autoplay: true },
      }),
      tags: JSON.stringify(['electronics', 'tech', 'gadgets', 'modern', 'products']),
      features: JSON.stringify([
        { id: 'compare', name: 'Product Compare', description: 'Side-by-side product comparison' },
        { id: 'specs', name: 'Tech Specs', description: 'Detailed specification tables' },
        { id: 'reviews', name: 'Expert Reviews', description: 'Built-in review system' },
      ]),
      colorSchemes: JSON.stringify([
        { id: 'dark', name: 'Dark Mode', primary: '#3B82F6', secondary: '#8B5CF6', accent: '#10B981', background: '#0F172A' },
        { id: 'light', name: 'Light Clean', primary: '#2563EB', secondary: '#7C3AED', accent: '#F59E0B', background: '#FFFFFF' },
        { id: 'cyber', name: 'Cyber', primary: '#06B6D4', secondary: '#8B5CF6', accent: '#F43F5E', background: '#1E1B4B' },
      ]),
      isPremium: false,
      price: 0,
      usageCount: 0,
      rating: 4.6,
      reviewCount: 73,
      isActive: true,
      isFeatured: true,
      sortOrder: 1,
    },
  });
  console.log(`  ✅ Created template: ${techStorePro.name}`);

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('✅ Template seeding completed successfully!');
  console.log('='.repeat(60));
  console.log(`
📊 Summary:
   - Categories: 4
   - Subcategories: 4
   - Templates: 5
      • Dapper Divine (Men's Fashion) ⭐ Featured
      • Men's Modern Fashion (Men's Fashion) ⭐ Featured  
      • Women's Boutique (Women's Fashion) ⭐ Featured
      • Aura Minimalist (Women's Fashion) ⭐ Featured
      • Tech Store Pro (Electronics) ⭐ Featured
  `);
}

main()
  .catch((e) => {
    console.error('❌ Error seeding templates:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
