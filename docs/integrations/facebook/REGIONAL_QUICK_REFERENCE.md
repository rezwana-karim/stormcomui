# Meta Commerce Regional Availability - Quick Reference

**Last Updated**: February 3, 2026

---

## 🚫 Bangladesh Status

| Feature | Status |
|---------|--------|
| Facebook Shops | ❌ NOT AVAILABLE |
| Instagram Shopping | ❌ NOT AVAILABLE |
| Checkout on Facebook/Instagram | ❌ NOT AVAILABLE |
| Meta Pixel | ✅ AVAILABLE |
| Conversions API | ✅ AVAILABLE |
| Product Catalogs (for Ads) | ✅ AVAILABLE |
| Messenger API | ✅ AVAILABLE |
| WhatsApp Business API | ✅ AVAILABLE |

---

## 📋 Recommended Strategy for Bangladesh

### What TO DO:

1. **Meta Pixel** - Install on all pages
   ```html
   fbq('init', '{PIXEL_ID}');
   fbq('track', 'PageView');
   ```

2. **Conversions API** - All purchase events
   ```
   POST /v24.0/{PIXEL_ID}/events
   ```

3. **Product Catalogs** - For Dynamic Ads retargeting
   ```
   POST /{BUSINESS_ID}/owned_product_catalogs
   ```

4. **Messenger** - Order confirmations, support

5. **WhatsApp Business** - Order updates (preferred in BD)

### What NOT TO DO:

❌ Don't try to enable Facebook Shop
❌ Don't try to enable Instagram Shopping tags
❌ Don't expect order webhooks from Facebook Commerce

---

## 🔧 Key Implementation Files

- **Region Config**: `src/lib/integrations/facebook/region-config.ts`
- **Full Documentation**: `docs/integrations/facebook/META_COMMERCE_REGIONAL_AVAILABILITY.md`
- **Conversions API Service**: `src/lib/integrations/facebook/conversions-service.ts`

---

## 📊 Event Match Quality (EMQ) Optimization

**Target Score: 8+**

Required parameters (in priority order):
1. `em` - Hashed email ✅
2. `ph` - Hashed phone ✅
3. `fbp` - Browser ID (from cookie) ✅
4. `fbc` - Click ID (from URL/cookie) ✅
5. `client_ip_address` - NOT hashed ✅
6. `client_user_agent` - NOT hashed ✅

---

## 🔗 Official Documentation

- Commerce Availability: https://www.facebook.com/business/help/211956363753509
- Conversions API: https://developers.facebook.com/docs/marketing-api/conversions-api
- Product Catalogs: https://developers.facebook.com/docs/marketing-api/catalog
- Messenger: https://developers.facebook.com/docs/messenger-platform
- WhatsApp: https://developers.facebook.com/docs/whatsapp/cloud-api

---

## ⚠️ Important Notes

1. **No announcement** for Bangladesh Facebook Shops expansion
2. **WhatsApp Commerce** may expand before Facebook Shops
3. Always detect region via `getRegionConfig(store.country)`
4. Show appropriate UI based on available features
