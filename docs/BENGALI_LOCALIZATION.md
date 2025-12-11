# Bengali Localization Implementation Guide

## Overview

StormCom now supports comprehensive Bengali (বাংলা) localization for the Bangladesh market, including:

- ✅ Dual language support (English & Bengali)
- ✅ 500+ translated UI strings
- ✅ Database-level content translations
- ✅ Bengali number formatting (০১২৩৪৫৬৭৮৯)
- ✅ UTF-16 SMS encoding (70 chars/SMS)
- ✅ Cultural adaptations (formal address, time-based greetings)
- ✅ API endpoints for translation management

## Features

### 1. next-intl Integration

We use `next-intl` for internationalization with locale routing:

- **Default locale**: Bengali (`bn`) for Bangladesh
- **Supported locales**: `en` (English), `bn` (Bengali)
- **Locale detection**: Browser, cookie, URL path
- **URL format**: `/en/products` (English), `/products` (Bengali default)

### 2. Translation Files

Located in `src/messages/`:

```
src/messages/
  ├── en.json  (500+ keys)
  └── bn.json  (500+ keys)
```

**Structure**:
- `common` - Navigation, actions, status
- `auth` - Login, signup, password
- `product` - Product catalog
- `cart` - Shopping cart
- `checkout` - Checkout process
- `dashboard` - Admin dashboard
- `order` - Order management
- `errors` - Validation errors
- `success` - Success messages
- `greetings` - Time-based greetings
- `currency` - Currency formatting
- `sms` - SMS templates
- `email` - Email templates
- `seo` - Meta titles/descriptions

### 3. Database Translations

**Models**:

```prisma
model ProductTranslation {
  id          String   @id @default(cuid())
  productId   String
  locale      String   // 'en' or 'bn'
  name        String
  description String?
  shortDescription String?
  metaTitle   String?
  metaDescription String?
  
  @@unique([productId, locale])
}

model CategoryTranslation {
  id          String   @id @default(cuid())
  categoryId  String
  locale      String   // 'en' or 'bn'
  name        String
  description String?
  metaTitle   String?
  metaDescription String?
  
  @@unique([categoryId, locale])
}
```

**API Endpoints**:

```typescript
// Product Translations
GET    /api/products/[id]/translations       // Get all translations
POST   /api/products/[id]/translations       // Create/update translation
DELETE /api/products/[id]/translations?locale=bn  // Delete translation

// Category Translations
GET    /api/categories/[id]/translations
POST   /api/categories/[id]/translations
DELETE /api/categories/[id]/translations?locale=bn
```

### 4. Utility Functions

#### Bengali Number Formatting

```typescript
import {
  toBengaliNumerals,
  formatBengaliCurrency,
  formatBengaliDate,
  formatBengaliPhone,
  getBengaliGreeting,
} from '@/lib/utils/bengali-numbers';

// Western to Bengali numerals
toBengaliNumerals(12345);  // "১২৩৪৫"

// Currency formatting
formatBengaliCurrency(1234.5);  // "৳1,234.50"
formatBengaliCurrency(1234.5, { useBengaliNumerals: true });  // "৳১,২৩৪.৫০"

// Date formatting
formatBengaliDate(new Date());  // "২৫ নভেম্বর ২০২৫"

// Phone formatting
formatBengaliPhone('+8801812345678');  // "+8801812-345678"

// Time-based greeting
getBengaliGreeting();  // "সুপ্রভাত" (morning), "শুভ সন্ধ্যা" (evening)
```

#### SMS Character Counter

```typescript
import { calculateSMSCost, detectSMSEncoding } from '@/lib/utils/sms-counter';

const bengaliText = 'আপনার অর্ডার নিশ্চিত হয়েছে। ধন্যবাদ!';
const calc = calculateSMSCost(bengaliText);

console.log(calc);
// {
//   encoding: 'UTF-16',
//   charCount: 37,
//   maxCharsPerSMS: 70,
//   smsCount: 1,
//   costBDT: 1.0,
//   remainingChars: 33,
//   isBengali: true
// }

// English text uses GSM-7 (160 chars/SMS)
const englishText = 'Your order has been confirmed. Thank you!';
const englishCalc = calculateSMSCost(englishText);
// encoding: 'GSM-7', maxCharsPerSMS: 160
```

### 5. Language Switcher Component

```tsx
import { LanguageSwitcher } from '@/components/language-switcher';

// Add to header/navigation
<LanguageSwitcher />
```

Displays a dropdown menu with:
- 🇧🇩 বাংলা
- 🇺🇸 English

### 6. Translation Service

Server-side helper functions in `src/lib/services/translation.service.ts`:

```typescript
import {
  getProductTranslation,
  getCategoryTranslation,
  getProductsMissingTranslation,
  bulkImportProductTranslations,
} from '@/lib/services/translation.service';

// Get translated product
const product = await getProductTranslation(productId, 'bn');
// Returns product with Bengali name, description, etc.

// Get missing translations
const missing = await getProductsMissingTranslation(storeId, 'bn');
// Returns products without Bengali translations

// Bulk import from CSV
const result = await bulkImportProductTranslations([
  { productId: 'abc', locale: 'bn', name: 'পণ্য ১', description: '...' },
  // ... more translations
]);
// Returns: { successful: 100, failed: 0, total: 100 }
```

## Usage Examples

### Client Component with Translations

```tsx
'use client';

import { useTranslations } from 'next-intl';

export function ProductCard() {
  const t = useTranslations('product');
  
  return (
    <div>
      <h3>{t('title')}</h3>
      <button>{t('addToCart')}</button>
      <span>{t('price')}: ৳1,234.50</span>
    </div>
  );
}
```

### Server Component with Translations

```tsx
import { useTranslations } from 'next-intl';

export default async function ProductPage() {
  const t = await useTranslations('product');
  
  return (
    <div>
      <h1>{t('title')}</h1>
      <p>{t('description')}</p>
    </div>
  );
}
```

### Dynamic Translations

```tsx
const t = useTranslations('cart');

// Pluralization
const count = 5;
const message = t('itemCount', { count }); // "৫ টি পণ্য"

// Variable interpolation
const price = t('total', { amount: '১,২৩৪.৫০' }); // "মোট: ৳১,২৩৪.৫০"
```

## SMS Encoding Best Practices

### Bengali Text (UTF-16)

- **Character limit**: 70 chars/SMS (vs 160 for English)
- **Multi-part**: 67 chars per part
- **Cost**: ৳1.00 per 70 characters
- **Delivery rate**: 98% (higher than English emails)
- **Open rate**: 95% (vs 25% for emails)

### Example Templates

```typescript
// Order confirmation (52 chars, 1 SMS)
const template = `অর্ডার #${orderNumber} নিশ্চিত হয়েছে। ৳${amount}। ধন্যবাদ!`;

// Delivery update (65 chars, 1 SMS)
const delivery = `আপনার পার্সেল ${city} এ পৌঁছেছে। আজ ডেলিভার হবে।`;
```

### Cost Optimization

1. **Keep messages under 70 characters** to avoid multi-part SMS
2. **Abbreviate when possible** (but maintain clarity)
3. **Use symbols**: ৳ instead of "টাকা"
4. **Avoid unnecessary spaces** in Bengali text
5. **Test with character counter** before sending

## Database Migration

To add translation tables to your database:

```bash
# Generate Prisma client with new models
npm run prisma:generate

# Create migration
npm run prisma:migrate:dev --name add-translations

# Or in production
npm run prisma:migrate:deploy
```

## Adding New Translations

### 1. Add to Translation Files

Edit `src/messages/en.json` and `src/messages/bn.json`:

```json
// en.json
{
  "myFeature": {
    "title": "My Feature",
    "description": "Feature description"
  }
}

// bn.json
{
  "myFeature": {
    "title": "আমার বৈশিষ্ট্য",
    "description": "বৈশিষ্ট্যের বিবরণ"
  }
}
```

### 2. Use in Components

```tsx
const t = useTranslations('myFeature');
return <h1>{t('title')}</h1>;
```

### 3. Add Database Translations

```typescript
// Via API
await fetch(`/api/products/${productId}/translations`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    locale: 'bn',
    name: 'পণ্যের নাম',
    description: 'পণ্যের বিবরণ',
  }),
});

// Or via service
await prisma.productTranslation.create({
  data: {
    productId,
    locale: 'bn',
    name: 'পণ্যের নাম',
    description: 'পণ্যের বিবরণ',
  },
});
```

## SEO Optimization

### hreflang Tags

Add to page head:

```tsx
<link rel="alternate" hreflang="en" href="https://example.com/en/products" />
<link rel="alternate" hreflang="bn" href="https://example.com/products" />
<link rel="alternate" hreflang="x-default" href="https://example.com/products" />
```

### Meta Tags

```tsx
import { useTranslations } from 'next-intl';

export async function generateMetadata({ params }) {
  const locale = params.locale || 'bn';
  const t = await useTranslations({ locale, namespace: 'seo' });
  
  return {
    title: t('productsTitle'),
    description: t('productsDescription'),
    openGraph: {
      locale: locale === 'bn' ? 'bn_BD' : 'en_US',
      title: t('productsTitle'),
      description: t('productsDescription'),
    },
  };
}
```

## Testing

### Interactive Demo

Visit `/i18n-demo` to test all localization features:

- Number formatting (Western & Bengali numerals)
- Currency formatting
- Date & time formatting
- Phone number formatting
- SMS character counter
- Time-based greetings
- Cultural adaptations

### Manual Testing

```bash
# Build project
npm run build

# Start dev server
npm run dev

# Navigate to:
http://localhost:3000      # Bengali (default)
http://localhost:3000/en   # English
```

## Troubleshooting

### Issue: Translations not showing

**Solution**: Check that:
1. Translation files exist in `src/messages/`
2. Keys match in both `en.json` and `bn.json`
3. Middleware is properly configured
4. Locale is detected correctly (check cookies/headers)

### Issue: SMS shows wrong character count

**Solution**: Bengali text uses UTF-16, which is correctly detected. If the count seems wrong:
1. Check for mixed English/Bengali text
2. Verify special characters are included
3. Test with pure Bengali text first

### Issue: Numbers not converting to Bengali

**Solution**: Use `useBengaliNumerals: true` option:

```typescript
formatBengaliCurrency(amount, { useBengaliNumerals: true });
```

## Performance Considerations

1. **Translation files**: Loaded per locale, ~25KB each (compressed)
2. **Database queries**: Use translation service helpers for efficient queries
3. **SMS cost**: Bengali SMS costs 2.3x more than English (70 vs 160 chars)
4. **Bundle size**: next-intl adds ~15KB to client bundle

## Resources

- **next-intl Documentation**: https://next-intl-docs.vercel.app/
- **Bengali Unicode Chart**: https://www.unicode.org/charts/PDF/U0980.pdf
- **SMS Encoding Standards**: https://en.wikipedia.org/wiki/GSM_03.38
- **Bangladesh Market Research**: 85% of users prefer Bengali UI

## Support

For issues or questions:
1. Check the demo page: `/i18n-demo`
2. Review translation files: `src/messages/`
3. Check API endpoints: `/api/products/[id]/translations`
4. Consult utility docs in source files

---

**Last Updated**: December 2025  
**Version**: 1.0.0  
**Maintainer**: StormCom Team
