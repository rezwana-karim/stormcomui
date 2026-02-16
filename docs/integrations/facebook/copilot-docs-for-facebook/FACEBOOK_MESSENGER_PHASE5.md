# Facebook Messenger Integration - Phase 5

## Overview

This phase implements a complete Facebook Messenger integration for StormCom, allowing store owners to manage customer conversations directly from the dashboard.

## Features

### 1. Messenger Service (`src/lib/integrations/facebook/messenger-service.ts`)

A comprehensive service class for interacting with Facebook's Messenger API:

- **fetchConversations()** - Retrieves paginated list of conversations from Facebook Graph API
- **getConversationMessages()** - Fetches messages for a specific conversation with cursor-based pagination
- **sendMessage()** - Sends messages to customers via Messenger
- **markAsRead()** - Marks conversations as read on Facebook
- **syncConversations()** - Syncs conversations to local database
- **syncConversationMessages()** - Syncs messages for a conversation to local database

Features:
- Automatic encryption/decryption of access tokens
- Error handling with proper Facebook API error types
- Support for attachments and rich media
- Pagination support for both conversations and messages

### 2. API Routes

#### Messages List & Send (`/api/integrations/facebook/messages`)

**GET** - List conversations
- Query params: `page`, `limit`, `search`, `unreadOnly`, `sync`
- Returns paginated list of conversations
- Supports search by customer name, email, or message snippet
- Filter by unread conversations
- Optional sync from Facebook before returning results
- Multi-tenant safe (filters by user's store)

**POST** - Send a message
- Body: `{ conversationId, recipientId, message }`
- Validates conversation ownership
- Sends message via Facebook Graph API
- Saves to local database
- Updates conversation metadata

#### Conversation Messages (`/api/integrations/facebook/messages/[conversationId]`)

**GET** - Fetch messages for a conversation
- Query params: `limit`, `cursor`, `sync`
- Cursor-based pagination for efficient loading
- Optional sync from Facebook before returning
- Returns conversation metadata along with messages
- Automatically parses attachments JSON

#### Mark as Read (`/api/integrations/facebook/messages/[conversationId]/read`)

**PATCH** - Mark conversation as read
- Updates Facebook API
- Updates local database (conversation and all messages)
- Gracefully handles API failures

### 3. UI Components

#### MessengerInbox (`src/components/integrations/facebook/messenger-inbox.tsx`)

Left sidebar component showing conversation list:
- **Search** - Debounced search across customer name, email, and message snippets
- **Filter** - Toggle between all conversations and unread only
- **Conversation Cards** - Display:
  - Customer avatar with initials
  - Customer name and email
  - Last message snippet
  - Relative timestamp (e.g., "5m ago", "2h ago")
  - Unread badge count
- **Refresh** - Manual sync button with loading state
- **Empty States** - User-friendly messages when no conversations exist
- **Active Selection** - Highlights selected conversation

#### MessageThread (`src/components/integrations/facebook/message-thread.tsx`)

Main thread view component:
- **Message List**:
  - Grouped by sender (customer vs page)
  - Different styling for incoming/outgoing messages
  - Support for attachments (images, files)
  - Relative timestamps
  - Auto-scroll to latest message
  - "Load more" button for older messages
- **Send Form**:
  - Textarea with auto-resize
  - Enter to send, Shift+Enter for new line
  - Send button with loading state
  - Disabled state when no recipient
- **Header**:
  - Customer avatar and name
  - Refresh/sync button
- **Empty State** - When no messages exist

### 4. Messenger Page

#### Server Component (`src/app/dashboard/integrations/facebook/messages/page.tsx`)

- Session validation
- Integration status checks:
  - Store exists
  - Facebook connected
  - Messenger enabled
- User-friendly error states for each scenario
- Suspense boundary with loading state

#### Client Component (`src/app/dashboard/integrations/facebook/messages/client.tsx`)

Two-column responsive layout:
- **Desktop**: Side-by-side inbox and thread
- **Mobile**: Full-screen thread with back button
- State management for selected conversation
- Empty state when no conversation selected

### 5. Dashboard Integration

Updated `src/components/integrations/facebook/dashboard.tsx`:
- Added "View Messages" button in connected state
- Positioned after "View Catalog" button
- Uses MessageCircle icon
- Only shown when `messengerEnabled` is true
- Links to `/dashboard/integrations/facebook/messages`

## Database Schema

Uses existing Prisma models:

```prisma
model FacebookConversation {
  id              String   @id @default(cuid())
  integrationId   String
  conversationId  String   // Facebook conversation ID
  customerId      String?  // Facebook user ID
  customerName    String?
  customerEmail   String?
  messageCount    Int      @default(0)
  unreadCount     Int      @default(0)
  snippet         String?  // Last message preview
  isArchived      Boolean  @default(false)
  lastMessageAt   DateTime?
  messages        FacebookMessage[]
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
}

model FacebookMessage {
  id                String   @id @default(cuid())
  conversationId    String
  facebookMessageId String   @unique
  text              String?
  attachments       String?  // JSON array
  fromUserId        String
  fromUserName      String?
  toUserId          String?
  isFromCustomer    Boolean
  isRead            Boolean  @default(false)
  deliveredAt       DateTime?
  readAt            DateTime?
  createdAt         DateTime @default(now())
}
```

## Security & Multi-tenancy

✅ **Authentication**: All routes check for valid session
✅ **Authorization**: Queries filtered by user's store (via membership)
✅ **Data Isolation**: Conversations scoped to integration, integration scoped to store
✅ **Input Validation**: Message text validation, conversation ownership checks
✅ **Token Security**: Access tokens encrypted at rest, decrypted in service layer

## Error Handling

- **Service Layer**: FacebookAPIError with specific error types
- **API Routes**: Proper HTTP status codes and error messages
- **UI Components**: User-friendly error toasts via sonner
- **Graceful Degradation**: API failures don't crash the UI

## Performance Optimizations

- **Pagination**: Both list-based (conversations) and cursor-based (messages)
- **Debounced Search**: 300ms debounce to reduce API calls
- **Efficient Loading**: Load more pattern instead of loading all at once
- **Auto-scroll**: Smart scrolling only on initial load and new messages
- **Optimistic Updates**: Add sent messages immediately to UI

## User Experience

- **Loading States**: Skeletons and spinners for async operations
- **Empty States**: Clear messaging when no data exists
- **Responsive Design**: Works on mobile, tablet, and desktop
- **Keyboard Navigation**: Enter to send, standard form controls
- **Visual Feedback**: Unread badges, timestamps, message grouping
- **Real-time Feel**: Auto-scroll, optimistic updates, smooth transitions

## Testing Checklist

- [ ] Connect Facebook page with Messenger enabled
- [ ] View conversations list
- [ ] Search conversations
- [ ] Filter unread conversations
- [ ] Refresh/sync conversations
- [ ] Select a conversation
- [ ] View messages in thread
- [ ] Send a message
- [ ] Verify message appears in thread
- [ ] Load older messages
- [ ] Mark conversation as read
- [ ] Test on mobile (responsive layout)
- [ ] Test with no conversations
- [ ] Test with no messages
- [ ] Test with long messages
- [ ] Test with attachments (if available)
- [ ] Test error states (network failures)
- [ ] Test multi-tenant isolation

## Future Enhancements

1. **Real-time Updates**: WebSocket or polling for new messages
2. **Rich Media**: Full support for images, videos, files in composer
3. **Templates**: Quick reply templates for common responses
4. **Assignment**: Assign conversations to team members
5. **Tags**: Tag conversations for organization
6. **Notes**: Internal notes on conversations
7. **Search**: Full-text search across all message history
8. **Analytics**: Response time, volume, satisfaction metrics
9. **Automation**: Auto-responses, chatbots
10. **Notifications**: Browser/email notifications for new messages

## API Endpoints Summary

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/integrations/facebook/messages` | List conversations |
| POST | `/api/integrations/facebook/messages` | Send message |
| GET | `/api/integrations/facebook/messages/[id]` | Get conversation messages |
| PATCH | `/api/integrations/facebook/messages/[id]/read` | Mark as read |

## Files Created

### Service Layer
- `src/lib/integrations/facebook/messenger-service.ts` (467 lines)

### API Routes
- `src/app/api/integrations/facebook/messages/route.ts` (280 lines)
- `src/app/api/integrations/facebook/messages/[conversationId]/route.ts` (154 lines)
- `src/app/api/integrations/facebook/messages/[conversationId]/read/route.ts` (115 lines)

### UI Components
- `src/components/integrations/facebook/messenger-inbox.tsx` (301 lines)
- `src/components/integrations/facebook/message-thread.tsx` (466 lines)

### Pages
- `src/app/dashboard/integrations/facebook/messages/page.tsx` (122 lines)
- `src/app/dashboard/integrations/facebook/messages/client.tsx` (122 lines)

### Updated
- `src/components/integrations/facebook/dashboard.tsx` (added View Messages button)

**Total Lines of Code**: ~2,027 lines

## Dependencies Used

All using existing shadcn-ui components:
- Button
- Card
- Input
- Textarea
- Badge
- Avatar
- ScrollArea
- Select
- Loader2 (lucide-react)
- MessageCircle (lucide-react)
- Send (lucide-react)
- Search (lucide-react)
- RefreshCw (lucide-react)

## Configuration

No additional configuration required. Uses existing:
- `FACEBOOK_APP_SECRET` (for API signature verification)
- Database models from Prisma schema
- NextAuth session management
- Existing encryption utilities

## Deployment Notes

1. Ensure `FACEBOOK_APP_SECRET` is set in environment
2. Run `npm run prisma:generate` to update Prisma client
3. Messenger must be enabled in Facebook integration settings
4. Page access token must have `pages_messaging` permission
5. No database migrations needed (uses existing schema)

## Production Readiness

✅ TypeScript strict mode compliant (except pre-existing webhook errors)
✅ ESLint clean (no new warnings/errors)
✅ Follows Next.js 16 App Router patterns
✅ Server/Client component separation
✅ Proper error boundaries and handling
✅ Multi-tenant safe
✅ Accessibility compliant (ARIA labels, keyboard navigation)
✅ Responsive design
✅ Loading and empty states
✅ User-friendly error messages

## Support & Troubleshooting

**Common Issues**:

1. **"Messenger not enabled"** - Enable Messenger in Facebook integration settings
2. **"Cannot send messages"** - Check page access token has `pages_messaging` permission
3. **Conversations not syncing** - Check access token validity, try reconnecting page
4. **Messages not sending** - Verify customer ID is valid Facebook user ID
5. **Empty conversation list** - Click refresh to sync from Facebook

**Debug Checklist**:
- Check browser console for errors
- Verify Facebook integration is active
- Check API route logs for errors
- Verify database records created
- Test Facebook API directly via Graph API Explorer
