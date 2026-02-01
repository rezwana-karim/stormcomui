# Facebook Messenger Integration - Quick Start Guide

## Prerequisites

Before testing the Messenger integration, ensure:

1. ✅ Facebook page is connected via `/dashboard/integrations/facebook`
2. ✅ `messengerEnabled` flag is set to `true` in the database
3. ✅ Page access token has `pages_messaging` permission
4. ✅ `FACEBOOK_APP_SECRET` environment variable is set

## Setup Steps

### 1. Enable Messenger for Your Integration

Run this SQL to enable Messenger on your Facebook integration:

```sql
UPDATE facebook_integrations 
SET "messengerEnabled" = true 
WHERE "storeId" = 'your-store-id';
```

Or use Prisma Studio:

```bash
npx prisma studio
```

Then navigate to `FacebookIntegration` and set `messengerEnabled` to `true`.

### 2. Verify Button Appears

1. Go to `/dashboard/integrations/facebook`
2. You should see a "View Messages" button (with MessageCircle icon)
3. Button appears after "View Catalog" button (if catalog exists)

### 3. Access Messenger Page

Click "View Messages" or navigate to:
```
/dashboard/integrations/facebook/messages
```

## Testing Workflow

### A. Initial Load

1. **Access the page** → Should see two-column layout
2. **Left sidebar** → Conversation list (may be empty initially)
3. **Right panel** → "Select a conversation" empty state
4. **Click refresh icon** → Syncs conversations from Facebook

### B. Conversation List Testing

**Search**:
- Type customer name → Filters conversations
- Type email → Filters conversations
- Type message text → Searches snippets
- Clear search → Shows all conversations

**Filter**:
- Select "All conversations" → Shows all
- Select "Unread only" → Shows only conversations with unread count > 0

**Refresh**:
- Click refresh icon → Re-syncs from Facebook
- Shows spinning icon while loading
- Updates conversation list

**Empty State**:
- No conversations → Shows friendly empty message
- Filtered with no results → Shows "No conversations" message

### C. Message Thread Testing

**View Messages**:
1. Click a conversation → Loads messages
2. Messages appear in chronological order (oldest to newest)
3. Customer messages → Left side with gray background
4. Your messages → Right side with primary color background
5. Each message shows timestamp

**Load More**:
- If > 50 messages → "Load older messages" button appears
- Click button → Loads next 50 messages
- Button disappears when all messages loaded

**Send Message**:
1. Type message in textarea
2. Press Enter → Sends message (Shift+Enter for new line)
3. Click send button → Sends message
4. Message appears immediately in thread (optimistic update)
5. Toast notification: "Message sent"

**Mark as Read**:
- When opening conversation with unread count > 0
- Automatically marks as read
- Unread badge disappears from inbox

**Sync Messages**:
- Click refresh icon in thread header
- Re-syncs messages from Facebook
- Shows spinning icon while loading

### D. Mobile Responsive Testing

**Desktop (≥768px)**:
- Side-by-side layout
- Inbox: 400px fixed width
- Thread: Flexible width
- Both visible simultaneously

**Mobile (<768px)**:
- Inbox shows in full width
- Click conversation → Thread opens in full screen
- Back button (←) in top-left → Returns to inbox
- Only one view visible at a time

### E. Error Scenarios

**Not Connected**:
- No Facebook integration → "Facebook Not Connected" message
- Link to integration page

**Messenger Disabled**:
- `messengerEnabled = false` → "Messenger Not Enabled" message
- Link to integration page

**Network Error**:
- Failed API call → Toast error message
- Data from previous load still visible

**Send Failed**:
- Invalid recipient → Error toast
- Network failure → Error toast with retry option

## API Testing (Optional)

### Test API Routes Directly

**List Conversations**:
```bash
curl http://localhost:3000/api/integrations/facebook/messages \
  -H "Cookie: next-auth.session-token=YOUR_TOKEN"
```

**Send Message**:
```bash
curl -X POST http://localhost:3000/api/integrations/facebook/messages \
  -H "Cookie: next-auth.session-token=YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "conversationId": "conv_xxx",
    "recipientId": "facebook_user_id",
    "message": "Hello from API!"
  }'
```

**Get Messages**:
```bash
curl http://localhost:3000/api/integrations/facebook/messages/conv_xxx \
  -H "Cookie: next-auth.session-token=YOUR_TOKEN"
```

**Mark as Read**:
```bash
curl -X PATCH http://localhost:3000/api/integrations/facebook/messages/conv_xxx/read \
  -H "Cookie: next-auth.session-token=YOUR_TOKEN"
```

## Database Verification

### Check Synced Conversations

```sql
SELECT 
  id,
  "conversationId",
  "customerName",
  "unreadCount",
  "messageCount",
  "lastMessageAt"
FROM facebook_conversations
WHERE "integrationId" = 'your-integration-id'
ORDER BY "lastMessageAt" DESC;
```

### Check Synced Messages

```sql
SELECT 
  id,
  "facebookMessageId",
  text,
  "fromUserName",
  "isFromCustomer",
  "createdAt"
FROM facebook_messages
WHERE "conversationId" = 'your-conversation-id'
ORDER BY "createdAt" ASC
LIMIT 10;
```

## Common Issues & Solutions

### Issue: "Messenger not enabled"
**Solution**: Set `messengerEnabled = true` in database

### Issue: Empty conversation list
**Solution**: 
1. Click refresh to sync from Facebook
2. Verify page has actual Messenger conversations
3. Check access token has `pages_messaging` permission

### Issue: Cannot send messages
**Solution**:
1. Verify `recipientId` is valid Facebook user ID
2. Check access token permissions
3. Ensure page is not in restricted mode

### Issue: Messages not syncing
**Solution**:
1. Check access token is still valid
2. Try reconnecting Facebook page
3. Check Facebook API status

### Issue: Layout broken on mobile
**Solution**:
1. Clear browser cache
2. Check viewport meta tag in layout
3. Verify Tailwind responsive classes

## Performance Tips

1. **Pagination**: Use "Load more" instead of loading all messages
2. **Search Debounce**: Wait 300ms before search executes
3. **Lazy Loading**: Images load as they scroll into view
4. **Optimistic Updates**: Messages appear immediately when sent

## Next Steps After Testing

1. ✅ Verify all features work as expected
2. ✅ Test on different devices and screen sizes
3. ✅ Test with real Facebook conversations
4. ✅ Verify multi-tenant isolation
5. ✅ Check performance with many conversations
6. ✅ Review error messages for clarity
7. ✅ Test keyboard navigation
8. ✅ Verify accessibility with screen reader

## Production Deployment Checklist

- [ ] Set `FACEBOOK_APP_SECRET` in production environment
- [ ] Verify database migrations applied
- [ ] Test with production Facebook app credentials
- [ ] Enable Messenger for production integrations
- [ ] Monitor API rate limits
- [ ] Set up error tracking (Sentry, etc.)
- [ ] Configure webhook for real-time updates (future)
- [ ] Test with high-volume conversations
- [ ] Verify performance metrics
- [ ] Document for end users

## Support Resources

- **Facebook Graph API Docs**: https://developers.facebook.com/docs/messenger-platform
- **Prisma Documentation**: https://www.prisma.io/docs
- **Next.js 16 Docs**: https://nextjs.org/docs
- **shadcn/ui Components**: https://ui.shadcn.com

## Feedback & Issues

If you encounter any issues:
1. Check browser console for errors
2. Check API route logs
3. Verify database records
4. Review FACEBOOK_MESSENGER_PHASE5.md documentation
5. Test API endpoints directly
6. Check Facebook API status page
