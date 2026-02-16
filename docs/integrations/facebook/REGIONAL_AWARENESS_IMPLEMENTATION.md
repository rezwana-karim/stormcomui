# Facebook Integration Regional Awareness Implementation

## Summary

This document outlines the implementation of regional awareness for the Facebook integration in StormCom. The primary motivation is that **Facebook Commerce/Shops is not available in Bangladesh** and several other regions.

## Regional Availability

### Bangladesh (BD) Country Status:
- ❌ **Facebook Shops** - NOT available
- ❌ **Instagram Shopping** - NOT available
- ❌ **Commerce Manager Orders** - NOT available
- ❌ **Native Checkout** - NOT available
- ✅ **Meta Pixel** - Available
- ✅ **Conversions API** - Available
- ✅ **Product Catalogs** - Available (for Dynamic Ads only)
- ✅ **Messenger** - Available
- ✅ **WhatsApp Business** - Available
- ✅ **Dynamic Ads** - Available

## Files Modified/Created

### New Files:
1. **`src/lib/integrations/facebook/region-config.ts`** (created by subagent)
   - Regional configuration data for all countries
   - Functions: `getRegionConfig()`, `isCommerceEnabled()`, `getAvailableFeatures()`, etc.

2. **`src/components/integrations/facebook/regional-status.tsx`**
   - New component showing regional availability status
   - `RegionalStatus` - Full expandable card with feature availability
   - `RegionalStatusBadge` - Inline badge for quick regional indication

3. **`docs/integrations/facebook/META_COMMERCE_REGIONAL_AVAILABILITY.md`** (created by subagent)
   - Comprehensive documentation of regional availability

4. **`docs/integrations/facebook/REGIONAL_QUICK_REFERENCE.md`** (created by subagent)
   - Quick reference guide for regional features

### Modified Files:
1. **`src/components/integrations/facebook/dashboard.tsx`**
   - Added `countryCode` prop (default: 'BD')
   - Integrated `RegionalStatus` component
   - Poll Orders and Sync Orders buttons disabled when commerce unavailable
   - Order Import feature card shows regional limitation badge
   - Not-connected state shows regional awareness before user connects

2. **`src/components/integrations/facebook/order-import.tsx`**
   - Added `countryCode` prop (default: 'BD')
   - Shows regional limitation message when commerce unavailable
   - Lists available alternatives (Pixel, CAPI, Messenger, Dynamic Ads)

3. **`src/app/dashboard/integrations/facebook/page.tsx`**
   - Queries `store.country` from database
   - Passes `countryCode` to `FacebookDashboard` and `FacebookOrderImport`

4. **`src/app/api/integrations/facebook/status/route.ts`**
   - Added `regional` object to response with full regional config
   - Returns available/unavailable features
   - Returns recommended strategy for the region

## UI/UX Changes

### Dashboard Overview Tab:
- Regional Status card appears after Health Status card
- Shows "Not Available" badges on Order Import feature
- Poll Orders and Sync Orders buttons are disabled with explanation
- Regional limitation alert displayed with orange warning styling

### Not Connected State:
- Shows Regional Status card expanded if commerce unavailable
- Feature list adapted based on regional availability
- Clear warning about which features are NOT available
- Lists available alternatives prominently

### Orders Tab:
- Full-screen regional limitation message when commerce unavailable
- Lists alternative tracking methods (Pixel, CAPI)
- Clear explanation that this is a Meta restriction, not StormCom

## API Response Changes

The `/api/integrations/facebook/status` endpoint now includes:

```json
{
  "regional": {
    "countryCode": "BD",
    "countryName": "Bangladesh",
    "commerceEnabled": false,
    "statusMessage": { "type": "warning", "title": "...", "description": "..." },
    "availableFeatures": ["Meta Pixel", "Conversions API", ...],
    "unavailableFeatures": ["Facebook Shop", "Instagram Shopping", ...],
    "recommendedStrategy": "messaging_first",
    "shopEnabled": false,
    "instagramShoppingEnabled": false,
    "conversionsApiEnabled": true,
    "messengerEnabled": true,
    "pixelEnabled": true
  }
}
```

## Recommended Next Steps

1. **Implement full Conversions API events** - Track all 17 standard events
2. **Add Meta Pixel to storefront** - Client-side tracking
3. **Configure Dynamic Ads** - Use product catalog for ad campaigns
4. **Enhance Messenger integration** - Primary customer support channel
5. **Consider WhatsApp Business integration** - Popular in Bangladesh

## Technical Notes

- Default country is 'BD' (Bangladesh) for this deployment
- Regional config can be extended for other countries
- Commerce availability can change - Meta may expand to more regions
- Recommended strategy for BD is "messaging_first" - focus on Messenger/WhatsApp

## References

- [Meta Commerce Supported Countries](https://www.facebook.com/business/help/211956363753509)
- [Conversions API Documentation](https://developers.facebook.com/docs/marketing-api/conversions-api)
- [Meta Pixel Implementation](https://developers.facebook.com/docs/meta-pixel)
