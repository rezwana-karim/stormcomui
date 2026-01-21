import { PrismaClient, ProductStatus, InventoryStatus } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Seed Men's Category Data
 * Creates men's parent category, sub-categories, and sample products
 */
export async function seedMenCategory(storeId: string) {
  console.log('👔 Seeding Men\'s Category...');

  // Create Men's parent category
  const menCategory = await prisma.category.create({
    data: {
      storeId,
      name: "Men's Fashion",
      slug: "men",
      description: "Discover timeless style and modern sophistication in our men's collection",
      image: "/men-category/men-hero.jpg",
      isPublished: true,
      sortOrder: 1,
      metaTitle: "Men's Fashion | Premium Clothing & Accessories",
      metaDescription: "Shop our curated collection of men's fashion featuring premium clothing, accessories, and footwear. Quality meets style.",
    },
  });
  console.log(`✅ Created Men's parent category`);

  // Create sub-categories
  const subCategories = await Promise.all([
    prisma.category.create({
      data: {
        storeId,
        name: "Shirts",
        slug: "shirts",
        description: "Premium shirts for every occasion",
        image: "/men-category/category-casual.jpg",
        parentId: menCategory.id,
        isPublished: true,
        sortOrder: 1,
      },
    }),
    prisma.category.create({
      data: {
        storeId,
        name: "Pants",
        slug: "pants",
        description: "Tailored and casual pants",
        image: "/men-category/category-tailoring.jpg",
        parentId: menCategory.id,
        isPublished: true,
        sortOrder: 2,
      },
    }),
    prisma.category.create({
      data: {
        storeId,
        name: "Jackets & Outerwear",
        slug: "jackets",
        description: "Stay stylish in any weather",
        image: "/men-category/category-casual.jpg",
        parentId: menCategory.id,
        isPublished: true,
        sortOrder: 3,
      },
    }),
    prisma.category.create({
      data: {
        storeId,
        name: "Accessories",
        slug: "accessories",
        description: "Complete your look with premium accessories",
        image: "/men-category/category-accessories.jpg",
        parentId: menCategory.id,
        isPublished: true,
        sortOrder: 4,
      },
    }),
    prisma.category.create({
      data: {
        storeId,
        name: "Shoes",
        slug: "shoes",
        description: "Step out in style",
        image: "/men-category/category-tailoring.jpg",
        parentId: menCategory.id,
        isPublished: true,
        sortOrder: 5,
      },
    }),
  ]);
  console.log(`✅ Created ${subCategories.length} sub-categories`);

  // Create brands
  const brands = await Promise.all([
    prisma.brand.create({
      data: {
        storeId,
        name: "Nike",
        slug: "nike",
        description: "Just Do It",
      },
    }),
    prisma.brand.create({
      data: {
        storeId,
        name: "Adidas",
        slug: "adidas",
        description: "Impossible is Nothing",
      },
    }),
    prisma.brand.create({
      data: {
        storeId,
        name: "Levi's",
        slug: "levis",
        description: "Quality never goes out of style",
      },
    }),
    prisma.brand.create({
      data: {
        storeId,
        name: "Ralph Lauren",
        slug: "ralph-lauren",
        description: "Classic American Style",
      },
    }),
  ]);
  console.log(`✅ Created ${brands.length} brands`);

  // Product data organized by sub-category
  const productsData = [
    // Shirts (4 products)
    {
      name: "Classic Oxford Shirt",
      slug: "classic-oxford-shirt",
      categoryId: subCategories[0].id,
      brandId: brands[3].id,
      price: 89.99,
      compareAtPrice: 120.00,
      description: "Timeless oxford weave shirt in premium cotton. Perfect for both casual and formal occasions.",
      shortDescription: "Premium cotton oxford shirt",
      image: "/men-category/product-1.jpg",
      isFeatured: true,
    },
    {
      name: "Linen Summer Shirt",
      slug: "linen-summer-shirt",
      categoryId: subCategories[0].id,
      brandId: brands[3].id,
      price: 69.99,
      description: "Breathable linen shirt for warm days. Relaxed fit with modern styling.",
      shortDescription: "Breathable linen shirt",
      image: "/men-category/product-2.jpg",
      isFeatured: false,
    },
    {
      name: "Fitted Dress Shirt",
      slug: "fitted-dress-shirt",
      categoryId: subCategories[0].id,
      brandId: brands[3].id,
      price: 79.99,
      compareAtPrice: 99.99,
      description: "Slim-fit dress shirt with non-iron finish. Available in multiple colors.",
      shortDescription: "Non-iron dress shirt",
      image: "/men-category/product-3.jpg",
      isFeatured: true,
    },
    {
      name: "Casual Chambray Shirt",
      slug: "casual-chambray-shirt",
      categoryId: subCategories[0].id,
      brandId: brands[2].id,
      price: 59.99,
      description: "Classic chambray fabric with modern fit. Perfect weekend wear.",
      shortDescription: "Modern chambray shirt",
      image: "/men-category/product-4.jpg",
      isFeatured: false,
    },

    // Pants (5 products)
    {
      name: "Slim Fit Chinos",
      slug: "slim-fit-chinos",
      categoryId: subCategories[1].id,
      brandId: brands[3].id,
      price: 79.99,
      description: "Versatile chinos with a slim, modern fit. Perfect for work or weekend.",
      shortDescription: "Modern slim-fit chinos",
      image: "/men-category/product-1.jpg",
      isFeatured: true,
    },
    {
      name: "Classic Denim Jeans",
      slug: "classic-denim-jeans",
      categoryId: subCategories[1].id,
      brandId: brands[2].id,
      price: 89.99,
      compareAtPrice: 110.00,
      description: "Timeless 501 original fit jeans. Made from premium denim.",
      shortDescription: "Original fit denim jeans",
      image: "/men-category/product-2.jpg",
      isFeatured: true,
    },
    {
      name: "Performance Joggers",
      slug: "performance-joggers",
      categoryId: subCategories[1].id,
      brandId: brands[0].id,
      price: 69.99,
      description: "Comfortable joggers with moisture-wicking technology.",
      shortDescription: "Athletic joggers",
      image: "/men-category/product-3.jpg",
      isFeatured: false,
    },
    {
      name: "Tailored Dress Pants",
      slug: "tailored-dress-pants",
      categoryId: subCategories[1].id,
      brandId: brands[3].id,
      price: 99.99,
      description: "Perfectly tailored dress pants for professional settings.",
      shortDescription: "Professional dress pants",
      image: "/men-category/product-4.jpg",
      isFeatured: false,
    },
    {
      name: "Cargo Utility Pants",
      slug: "cargo-utility-pants",
      categoryId: subCategories[1].id,
      brandId: brands[0].id,
      price: 74.99,
      description: "Modern cargo pants with functional pockets and comfortable fit.",
      shortDescription: "Modern cargo pants",
      image: "/men-category/product-1.jpg",
      isFeatured: false,
    },

    // Jackets (5 products)
    {
      name: "Windbreaker Jacket",
      slug: "windbreaker-jacket",
      categoryId: subCategories[2].id,
      brandId: brands[0].id,
      price: 129.99,
      compareAtPrice: 160.00,
      description: "Lightweight windbreaker with packable design. Perfect for active lifestyles.",
      shortDescription: "Lightweight packable jacket",
      image: "/men-category/product-2.jpg",
      isFeatured: true,
    },
    {
      name: "Leather Bomber Jacket",
      slug: "leather-bomber-jacket",
      categoryId: subCategories[2].id,
      brandId: brands[3].id,
      price: 299.99,
      description: "Premium leather bomber jacket with classic styling.",
      shortDescription: "Premium leather bomber",
      image: "/men-category/product-3.jpg",
      isFeatured: true,
    },
    {
      name: "Denim Trucker Jacket",
      slug: "denim-trucker-jacket",
      categoryId: subCategories[2].id,
      brandId: brands[2].id,
      price: 98.99,
      description: "Iconic trucker jacket in premium denim. A timeless wardrobe essential.",
      shortDescription: "Classic trucker jacket",
      image: "/men-category/product-4.jpg",
      isFeatured: false,
    },
    {
      name: "Puffer Down Jacket",
      slug: "puffer-down-jacket",
      categoryId: subCategories[2].id,
      brandId: brands[1].id,
      price: 189.99,
      description: "Warm down-filled puffer jacket for cold weather.",
      shortDescription: "Insulated puffer jacket",
      image: "/men-category/product-1.jpg",
      isFeatured: false,
    },
    {
      name: "Track Jacket",
      slug: "track-jacket",
      categoryId: subCategories[2].id,
      brandId: brands[1].id,
      price: 79.99,
      description: "Retro-inspired track jacket with modern comfort.",
      shortDescription: "Retro track jacket",
      image: "/men-category/product-2.jpg",
      isFeatured: false,
    },

    // Accessories (4 products)
    {
      name: "Leather Belt",
      slug: "leather-belt",
      categoryId: subCategories[3].id,
      brandId: brands[3].id,
      price: 49.99,
      description: "Full-grain leather belt with classic buckle. Available in multiple colors.",
      shortDescription: "Full-grain leather belt",
      image: "/men-category/category-accessories.jpg",
      isFeatured: false,
    },
    {
      name: "Canvas Backpack",
      slug: "canvas-backpack",
      categoryId: subCategories[3].id,
      brandId: brands[0].id,
      price: 89.99,
      description: "Durable canvas backpack with laptop compartment.",
      shortDescription: "Durable canvas backpack",
      image: "/men-category/category-accessories.jpg",
      isFeatured: true,
    },
    {
      name: "Wool Beanie",
      slug: "wool-beanie",
      categoryId: subCategories[3].id,
      brandId: brands[1].id,
      price: 29.99,
      description: "Warm wool beanie for cold weather. Classic fit.",
      shortDescription: "Warm wool beanie",
      image: "/men-category/category-accessories.jpg",
      isFeatured: false,
    },
    {
      name: "Leather Wallet",
      slug: "leather-wallet",
      categoryId: subCategories[3].id,
      brandId: brands[3].id,
      price: 59.99,
      description: "Slim bifold wallet in premium leather with RFID protection.",
      shortDescription: "RFID leather wallet",
      image: "/men-category/category-accessories.jpg",
      isFeatured: false,
    },

    // Shoes (4 products)
    {
      name: "Running Sneakers",
      slug: "running-sneakers",
      categoryId: subCategories[4].id,
      brandId: brands[0].id,
      price: 129.99,
      compareAtPrice: 150.00,
      description: "High-performance running sneakers with responsive cushioning.",
      shortDescription: "Performance running shoes",
      image: "/men-category/category-tailoring.jpg",
      isFeatured: true,
    },
    {
      name: "Classic Leather Oxfords",
      slug: "classic-leather-oxfords",
      categoryId: subCategories[4].id,
      brandId: brands[3].id,
      price: 159.99,
      description: "Timeless oxford dress shoes in premium leather.",
      shortDescription: "Premium oxford shoes",
      image: "/men-category/category-tailoring.jpg",
      isFeatured: false,
    },
    {
      name: "Canvas Sneakers",
      slug: "canvas-sneakers",
      categoryId: subCategories[4].id,
      brandId: brands[1].id,
      price: 69.99,
      description: "Classic canvas sneakers for everyday wear.",
      shortDescription: "Everyday canvas sneakers",
      image: "/men-category/category-tailoring.jpg",
      isFeatured: false,
    },
    {
      name: "Hiking Boots",
      slug: "hiking-boots",
      categoryId: subCategories[4].id,
      brandId: brands[0].id,
      price: 149.99,
      description: "Durable hiking boots with waterproof construction.",
      shortDescription: "Waterproof hiking boots",
      image: "/men-category/category-tailoring.jpg",
      isFeatured: false,
    },
  ];

  // Create products
  const products = [];
  for (const productData of productsData) {
    const product = await prisma.product.create({
      data: {
        storeId,
        name: productData.name,
        slug: productData.slug,
        categoryId: productData.categoryId,
        brandId: productData.brandId,
        price: productData.price,
        compareAtPrice: productData.compareAtPrice || null,
        description: productData.description,
        shortDescription: productData.shortDescription,
        sku: `MEN-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
        barcode: `${Math.floor(Math.random() * 9000000000000) + 1000000000000}`,
        trackInventory: true,
        inventoryQty: Math.floor(Math.random() * 100) + 20,
        lowStockThreshold: 10,
        inventoryStatus: InventoryStatus.IN_STOCK,
        images: JSON.stringify([productData.image]),
        thumbnailUrl: productData.image,
        status: ProductStatus.ACTIVE,
        publishedAt: new Date(),
        isFeatured: productData.isFeatured,
        metaTitle: `${productData.name} | Men's Fashion`,
        metaDescription: productData.shortDescription,
      },
    });
    products.push(product);

    // Create product variants (sizes)
    const sizes = ["S", "M", "L", "XL"];
    for (const size of sizes) {
      await prisma.productVariant.create({
        data: {
          productId: product.id,
          name: `${productData.name} - ${size}`,
          sku: `${product.sku}-${size}`,
          inventoryQty: Math.floor(Math.random() * 25) + 5,
          lowStockThreshold: 5,
          options: JSON.stringify({ size }),
          isDefault: size === "M",
        },
      });
    }
  }

  console.log(`✅ Created ${products.length} men's products with variants`);
  console.log('👔 Men\'s Category seeding complete!');
  
  return {
    category: menCategory,
    subCategories,
    brands,
    products,
  };
}

// Standalone execution support
if (require.main === module) {
  async function run() {
    try {
      // You need to provide a valid storeId
      const storeId = process.env.STORE_ID || 'your-store-id';
      if (storeId === 'your-store-id') {
        console.error('❌ Please set STORE_ID environment variable');
        process.exit(1);
      }
      
      await seedMenCategory(storeId);
      await prisma.$disconnect();
    } catch (error) {
      console.error('❌ Error seeding men\'s category:', error);
      await prisma.$disconnect();
      process.exit(1);
    }
  }
  
  run();
}
