/**
 * Seed Templates Script
 * 
 * Seeds the template categories, subcategories, and templates into the database.
 * Run with: npx ts-node scripts/seed-templates.ts
 * Or: npx tsx scripts/seed-templates.ts
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🎨 Starting template seeding...');

  // Clean existing template data
  console.log('🧹 Cleaning existing template data...');
  await prisma.storeTemplate.deleteMany();
  await prisma.templateSubcategory.deleteMany();
  await prisma.templateCategory.deleteMany();

  // Create E-commerce Category
  console.log('📁 Creating template categories...');
  const ecommerceCategory = await prisma.templateCategory.create({
    data: {
      name: 'E-commerce',
      slug: 'ecommerce',
      description: 'Professional templates for online stores, fashion boutiques, and retail businesses',
      icon: 'shopping-cart',
      sortOrder: 1,
      isActive: true,
    },
  });
  console.log(`✅ Created category: ${ecommerceCategory.name}`);

  // Create Food & Restaurant Category
  const foodCategory = await prisma.templateCategory.create({
    data: {
      name: 'Food & Restaurant',
      slug: 'food-restaurant',
      description: 'Templates for restaurants, cafes, food delivery, and culinary businesses',
      icon: 'utensils',
      sortOrder: 2,
      isActive: true,
    },
  });
  console.log(`✅ Created category: ${foodCategory.name}`);

  // Create Services Category
  const servicesCategory = await prisma.templateCategory.create({
    data: {
      name: 'Services',
      slug: 'services',
      description: 'Templates for salons, spas, consulting, and service-based businesses',
      icon: 'briefcase',
      sortOrder: 3,
      isActive: true,
    },
  });
  console.log(`✅ Created category: ${servicesCategory.name}`);

  // Create E-commerce Subcategories
  console.log('📂 Creating subcategories...');
  const mensFashion = await prisma.templateSubcategory.create({
    data: {
      categoryId: ecommerceCategory.id,
      name: "Men's Fashion",
      slug: 'mens-fashion',
      description: 'Stylish templates for men\'s clothing, accessories, and fashion stores',
      icon: 'shirt',
      sortOrder: 1,
      isActive: true,
    },
  });
  console.log(`✅ Created subcategory: ${mensFashion.name}`);

  const womensFashion = await prisma.templateSubcategory.create({
    data: {
      categoryId: ecommerceCategory.id,
      name: "Women's Fashion",
      slug: 'womens-fashion',
      description: 'Elegant templates for women\'s boutiques and fashion stores',
      icon: 'shirt',
      sortOrder: 2,
      isActive: true,
    },
  });
  console.log(`✅ Created subcategory: ${womensFashion.name}`);

  const electronics = await prisma.templateSubcategory.create({
    data: {
      categoryId: ecommerceCategory.id,
      name: 'Electronics',
      slug: 'electronics',
      description: 'Modern templates for tech stores, gadgets, and electronics',
      icon: 'cpu',
      sortOrder: 3,
      isActive: true,
    },
  });
  console.log(`✅ Created subcategory: ${electronics.name}`);

  const jewelryAccessories = await prisma.templateSubcategory.create({
    data: {
      categoryId: ecommerceCategory.id,
      name: 'Jewelry & Accessories',
      slug: 'jewelry-accessories',
      description: 'Luxurious templates for jewelry, watches, and accessories',
      icon: 'gem',
      sortOrder: 4,
      isActive: true,
    },
  });
  console.log(`✅ Created subcategory: ${jewelryAccessories.name}`);

  // Create Templates
  console.log('🎨 Creating templates...');

  // Dapper Divine Template - Premium Men's Fashion
  const dapperDivine = await prisma.storeTemplate.create({
    data: {
      subcategoryId: mensFashion.id,
      name: 'Dapper Divine',
      slug: 'dapper-divine',
      description: 'Sophisticated and luxurious men\'s fashion template with premium aesthetics, elegant typography, and refined product displays perfect for high-end menswear boutiques',
      shortDescription: 'Luxury menswear template',
      thumbnailUrl: 'https://images.unsplash.com/photo-1490578474895-699cd4e2cf59?w=800&h=600&fit=crop',
      demoUrl: 'https://dapper-divine-demo.vercel.app',
      storefrontConfig: JSON.stringify({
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
          backgroundImage: '/templates/dapper/hero-bg.jpg',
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
          columns: { mobile: 1, tablet: 2, desktop: 4 },
        },
        categories: {
          enabled: true,
          title: 'Shop by Collection',
          subtitle: 'Discover our refined categories',
          showViewAll: true,
          maxCategories: 6,
          displayStyle: 'grid',
        },
        trustBadges: {
          enabled: true,
          badges: [
            { id: 'shipping', enabled: true, icon: 'truck', title: 'Complimentary Shipping', description: 'On orders over $200' },
            { id: 'secure', enabled: true, icon: 'shield', title: 'Secure Payment', description: 'Encrypted checkout' },
            { id: 'support', enabled: true, icon: 'clock', title: 'Personal Styling', description: 'Expert assistance' },
            { id: 'returns', enabled: true, icon: 'refresh', title: 'Easy Returns', description: '30-day return policy' },
          ],
        },
        newsletter: {
          enabled: true,
          title: 'Join the Elite',
          subtitle: 'Be the first to access exclusive collections and VIP events',
          placeholder: 'Your email address',
          buttonText: 'Subscribe',
          successMessage: 'Welcome to the Dapper Divine family',
        },
      }),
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
      isActive: true,
      isFeatured: true,
      sortOrder: 1,
    },
  });
  console.log(`✅ Created template: ${dapperDivine.name}`);

  // Men's Modern Fashion Template
  const mensModern = await prisma.storeTemplate.create({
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
          typography: { fontFamily: 'geist', baseFontSize: 16, headingScale: 1.25 },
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
        featuredProducts: {
          enabled: true,
          title: 'Featured Products',
          subtitle: 'Hand-picked favorites just for you',
          showViewAll: true,
          productsCount: 8,
          cardStyle: 'standard',
          columns: { mobile: 1, tablet: 2, desktop: 4 },
        },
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
      isActive: true,
      isFeatured: true,
      sortOrder: 2,
    },
  });
  console.log(`✅ Created template: ${mensModern.name}`);

  // Women's Boutique Template
  const womensBoutique = await prisma.storeTemplate.create({
    data: {
      subcategoryId: womensFashion.id,
      name: "Women's Boutique",
      slug: 'womens-boutique',
      description: 'Elegant and sophisticated template for women\'s fashion boutiques with beautiful product galleries',
      shortDescription: 'Elegant women\'s fashion template',
      thumbnailUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&h=600&fit=crop',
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
          typography: { fontFamily: 'geist', baseFontSize: 16, headingScale: 1.25 },
          layout: 'full-width',
          borderRadius: 'lg',
        },
        hero: {
          enabled: true,
          style: 'image',
          title: 'Discover Your Style',
          subtitle: 'Curated fashion for the modern woman',
          backgroundGradient: 'from-pink-50 via-rose-50 to-amber-50',
          overlayOpacity: 0,
          alignment: 'center',
          minHeight: 'lg',
          primaryCTA: { text: 'Shop Now', link: '/products', variant: 'primary' },
          secondaryCTA: { text: 'Browse Categories', link: '/categories', variant: 'outline' },
        },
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
      isActive: true,
      isFeatured: true,
      sortOrder: 1,
    },
  });
  console.log(`✅ Created template: ${womensBoutique.name}`);

  // Tech Store Pro Template
  const techStore = await prisma.storeTemplate.create({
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
          typography: { fontFamily: 'geist', baseFontSize: 16, headingScale: 1.25 },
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
          secondaryCTA: { text: 'Browse Categories', link: '/categories', variant: 'outline' },
        },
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
      isActive: true,
      isFeatured: true,
      sortOrder: 1,
    },
  });
  console.log(`✅ Created template: ${techStore.name}`);

  console.log('\n🎉 Template seeding completed!');
  console.log(`📊 Summary:`);
  console.log(`   - Categories: 3`);
  console.log(`   - Subcategories: 4`);
  console.log(`   - Templates: 4 (including Dapper Divine)`);
}

main()
  .catch((e) => {
    console.error('❌ Error seeding templates:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
