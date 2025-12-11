/**
 * Translation Service
 * 
 * Provides utilities for fetching and managing translated content
 * for products and categories in the database.
 */

import { prisma } from '@/lib/prisma';

export type Locale = 'en' | 'bn';

/**
 * Get translated product data
 * Falls back to default language (English) if translation not found
 */
export async function getProductTranslation(
  productId: string,
  locale: Locale = 'en'
) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: {
      translations: {
        where: { locale },
      },
    },
  });

  if (!product) {
    return null;
  }

  // If translation exists, merge it with product data
  if (product.translations.length > 0) {
    const translation = product.translations[0];
    return {
      ...product,
      name: translation.name || product.name,
      description: translation.description || product.description,
      shortDescription: translation.shortDescription || product.shortDescription,
      metaTitle: translation.metaTitle || product.metaTitle,
      metaDescription: translation.metaDescription || product.metaDescription,
      locale,
    };
  }

  // Return default product data with locale indicator
  return {
    ...product,
    locale: 'en', // Default locale
  };
}

/**
 * Get translated category data
 * Falls back to default language (English) if translation not found
 */
export async function getCategoryTranslation(
  categoryId: string,
  locale: Locale = 'en'
) {
  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    include: {
      translations: {
        where: { locale },
      },
    },
  });

  if (!category) {
    return null;
  }

  // If translation exists, merge it with category data
  if (category.translations.length > 0) {
    const translation = category.translations[0];
    return {
      ...category,
      name: translation.name || category.name,
      description: translation.description || category.description,
      metaTitle: translation.metaTitle || category.metaTitle,
      metaDescription: translation.metaDescription || category.metaDescription,
      locale,
    };
  }

  // Return default category data with locale indicator
  return {
    ...category,
    locale: 'en', // Default locale
  };
}

/**
 * Get multiple products with translations
 */
export async function getProductsWithTranslations(
  productIds: string[],
  locale: Locale = 'en'
) {
  const products = await prisma.product.findMany({
    where: {
      id: { in: productIds },
    },
    include: {
      translations: {
        where: { locale },
      },
    },
  });

  return products.map((product) => {
    if (product.translations.length > 0) {
      const translation = product.translations[0];
      return {
        ...product,
        name: translation.name || product.name,
        description: translation.description || product.description,
        shortDescription: translation.shortDescription || product.shortDescription,
        locale,
      };
    }
    return { ...product, locale: 'en' };
  });
}

/**
 * Get multiple categories with translations
 */
export async function getCategoriesWithTranslations(
  categoryIds: string[],
  locale: Locale = 'en'
) {
  const categories = await prisma.category.findMany({
    where: {
      id: { in: categoryIds },
    },
    include: {
      translations: {
        where: { locale },
      },
    },
  });

  return categories.map((category) => {
    if (category.translations.length > 0) {
      const translation = category.translations[0];
      return {
        ...category,
        name: translation.name || category.name,
        description: translation.description || category.description,
        locale,
      };
    }
    return { ...category, locale: 'en' };
  });
}

/**
 * Check if a product has translation for a specific locale
 */
export async function hasProductTranslation(
  productId: string,
  locale: Locale
): Promise<boolean> {
  const count = await prisma.productTranslation.count({
    where: {
      productId,
      locale,
    },
  });
  return count > 0;
}

/**
 * Check if a category has translation for a specific locale
 */
export async function hasCategoryTranslation(
  categoryId: string,
  locale: Locale
): Promise<boolean> {
  const count = await prisma.categoryTranslation.count({
    where: {
      categoryId,
      locale,
    },
  });
  return count > 0;
}

/**
 * Get all products missing translations for a specific locale
 */
export async function getProductsMissingTranslation(
  storeId: string,
  locale: Locale
) {
  const products = await prisma.product.findMany({
    where: {
      storeId,
      translations: {
        none: {
          locale,
        },
      },
    },
    select: {
      id: true,
      name: true,
      sku: true,
    },
  });

  return products;
}

/**
 * Get all categories missing translations for a specific locale
 */
export async function getCategoriesMissingTranslation(
  storeId: string,
  locale: Locale
) {
  const categories = await prisma.category.findMany({
    where: {
      storeId,
      translations: {
        none: {
          locale,
        },
      },
    },
    select: {
      id: true,
      name: true,
      slug: true,
    },
  });

  return categories;
}

/**
 * Extract locale from Accept-Language header
 */
export function getLocaleFromHeader(acceptLanguage: string | null): Locale {
  if (!acceptLanguage) {
    return 'en';
  }

  // Parse Accept-Language header
  // Format: "bn-BD,bn;q=0.9,en-US;q=0.8,en;q=0.7"
  const locales = acceptLanguage.split(',').map((lang) => {
    const [locale] = lang.trim().split(';');
    return locale.split('-')[0]; // Get language code only
  });

  // Check if Bengali is preferred
  if (locales.includes('bn')) {
    return 'bn';
  }

  return 'en';
}

/**
 * Bulk import translations from CSV data
 * Expected format: productId/categoryId, locale, name, description, ...
 */
export async function bulkImportProductTranslations(
  translations: Array<{
    productId: string;
    locale: Locale;
    name: string;
    description?: string;
    shortDescription?: string;
    metaTitle?: string;
    metaDescription?: string;
  }>
) {
  const results = await Promise.allSettled(
    translations.map((translation) =>
      prisma.productTranslation.upsert({
        where: {
          productId_locale: {
            productId: translation.productId,
            locale: translation.locale,
          },
        },
        create: translation,
        update: {
          name: translation.name,
          description: translation.description,
          shortDescription: translation.shortDescription,
          metaTitle: translation.metaTitle,
          metaDescription: translation.metaDescription,
        },
      })
    )
  );

  const successful = results.filter((r) => r.status === 'fulfilled').length;
  const failed = results.filter((r) => r.status === 'rejected').length;

  return { successful, failed, total: translations.length };
}

/**
 * Bulk import category translations
 */
export async function bulkImportCategoryTranslations(
  translations: Array<{
    categoryId: string;
    locale: Locale;
    name: string;
    description?: string;
    metaTitle?: string;
    metaDescription?: string;
  }>
) {
  const results = await Promise.allSettled(
    translations.map((translation) =>
      prisma.categoryTranslation.upsert({
        where: {
          categoryId_locale: {
            categoryId: translation.categoryId,
            locale: translation.locale,
          },
        },
        create: translation,
        update: {
          name: translation.name,
          description: translation.description,
          metaTitle: translation.metaTitle,
          metaDescription: translation.metaDescription,
        },
      })
    )
  );

  const successful = results.filter((r) => r.status === 'fulfilled').length;
  const failed = results.filter((r) => r.status === 'rejected').length;

  return { successful, failed, total: translations.length };
}
