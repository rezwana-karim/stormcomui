# GitHub Models AI Assistant Integration

## Overview

The AI Assistant feature integrates GitHub Models into the StormCom multi-tenant SaaS platform, providing users with AI-powered conversational capabilities directly within the dashboard.

## Features

### ✅ Implemented Features

- **Real-time Chat Interface** - Interactive chat UI with message history
- **GitHub Models Integration** - Powered by Meta's Llama-3.2-11B-Vision-Instruct model
- **Authentication Required** - Secure access with NextAuth integration
- **Conversation Context** - Maintains conversation history for better responses
- **Error Handling** - Graceful error messages and fallbacks
- **Configuration Detection** - Automatically checks if GitHub token is configured
- **shadcn/ui Components** - Beautiful, accessible UI using existing design system
- **Responsive Design** - Works seamlessly on desktop and mobile devices
- **Loading States** - Visual feedback during API calls
- **Keyboard Shortcuts** - Enter to send, Shift+Enter for new line

## File Structure

```
src/
├── app/
│   ├── api/
│   │   └── ai/
│   │       └── chat/
│   │           └── route.ts           # API endpoint for AI chat
│   └── dashboard/
│       └── ai-assistant/
│           ├── page.tsx               # Server component (auth check)
│           └── ai-assistant-client.tsx # Client component (UI)
├── components/
│   └── app-sidebar.tsx                # Updated with AI Assistant nav item
└── lib/
    └── env.ts                          # Updated with COPILOT_GITHUB_TOKEN validation
```

## Setup Instructions

### 1. Environment Configuration

Add your GitHub Personal Access Token to `.env.local`:

```env
COPILOT_GITHUB_TOKEN="ghp_your_github_personal_access_token_here"
```

### 2. Generate GitHub PAT

1. Go to [GitHub Settings → Developer Settings → Personal Access Tokens](https://github.com/settings/tokens)
2. Click "Generate new token (classic)" or "Fine-grained tokens"
3. Add the token with appropriate scopes for GitHub Models access
4. Copy the generated token
5. Add it to your `.env.local` file

### 3. Restart Application

After adding the token, restart your development server:

```bash
npm run dev
```

## API Endpoints

### POST /api/ai/chat

Send a message to the AI assistant.

**Request Body:**

```typescript
{
  message: string;              // User message (required, 1-4000 chars)
  model?: string;               // AI model (optional, default: "meta-llama/Llama-3.2-11B-Vision-Instruct")
  temperature?: number;         // Response randomness (optional, 0-2, default: 1.0)
  maxTokens?: number;          // Max response length (optional, 1-4000, default: 1000)
  conversationHistory?: Array<{ // Previous messages for context
    role: "user" | "assistant" | "system";
    content: string;
  }>;
}
```

**Response:**

```typescript
{
  message: string;              // AI assistant's response
  model: string;                // Model used for generation
  usage: {                      // Token usage statistics
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
  finishReason: string;        // Completion reason ("stop", "length", etc.)
}
```

**Error Responses:**

- `401 Unauthorized` - User not authenticated
- `400 Bad Request` - Invalid request parameters
- `503 Service Unavailable` - GitHub token not configured
- `500 Internal Server Error` - AI service error

### GET /api/ai/chat

Check AI service configuration status.

**Response:**

```typescript
{
  configured: boolean;          // Whether COPILOT_GITHUB_TOKEN is set
  available: boolean;           // Whether service is available
  endpoint: string;             // GitHub Models API endpoint
  defaultModel: string;         // Default AI model
}
```

## UI Components

### Main Chat Interface

- **Location:** `/dashboard/ai-assistant`
- **Components Used:**
  - `Card` - Main container
  - `ScrollArea` - Message history
  - `Textarea` - Message input
  - `Button` - Send action
  - `Skeleton` - Loading state
  - `Alert` - Configuration warnings

### Navigation Integration

The AI Assistant is accessible from the dashboard sidebar:

- **Icon:** IconFileAi (Tabler Icons)
- **Label:** "AI Assistant"
- **Permission:** None (available to all authenticated users)
- **Position:** After Analytics, before Stores

## User Experience

### First-Time Use

1. User navigates to `/dashboard/ai-assistant`
2. If not authenticated, redirected to login
3. If GitHub token not configured, shows setup instructions
4. If configured, shows empty chat interface with welcome message

### Chat Flow

1. User types a message in the textarea
2. Presses Enter or clicks Send button
3. Message appears in chat history
4. Loading indicator shows while AI processes
5. AI response appears in chat history
6. Conversation continues with full context

### Error Handling

- **No Token:** Shows configuration instructions with documentation link
- **API Error:** Displays user-friendly error message
- **Network Error:** Shows error toast notification
- **Invalid Input:** Validates message length (1-4000 characters)

## Technical Details

### Dependencies

```json
{
  "@azure-rest/ai-inference": "^1.0.0-beta.6",
  "@azure/core-auth": "^1.0.0",
  "@azure/core-sse": "^2.0.0"
}
```

**Note:** `@azure-rest/ai-inference` is currently in beta as this is the latest version available for GitHub Models integration. The package is stable for production use with GitHub Models API. Monitor the [Azure SDK repository](https://github.com/Azure/azure-sdk-for-js) for stable releases.

### Request Validation

Using Zod schema for type-safe validation:

```typescript
const chatRequestSchema = z.object({
  message: z.string().min(1).max(4000),
  model: z.string().optional().default("meta-llama/Llama-3.2-11B-Vision-Instruct"),
  temperature: z.number().min(0).max(2).optional().default(1.0),
  maxTokens: z.number().min(1).max(4000).optional().default(1000),
  conversationHistory: z.array(z.object({
    role: z.enum(["user", "assistant", "system"]),
    content: z.string()
  })).optional().default([]),
});
```

### Authentication

- Uses NextAuth `getServerSession` for server-side auth checks
- Client-side session check via `useSession` hook
- Redirects to login if not authenticated

### State Management

- Local React state for message history
- No external state management library needed
- Auto-scroll to latest message
- Persistent conversation during session

## Multi-Tenancy Considerations

- **User Authentication:** Required for all requests
- **Organization Filtering:** Not applicable (AI assistant is user-level, not org-level)
- **Data Isolation:** Each user has their own conversation history (client-side)
- **API Rate Limiting:** Consider adding rate limiting in future updates

## Future Enhancements

### Potential Improvements

1. **Persistent History** - Save conversations to database
2. **Multiple Conversations** - Support for multiple chat threads
3. **Organization Context** - Add organization-specific context to prompts
4. **Model Selection** - Allow users to choose different AI models
5. **Streaming Responses** - Real-time token streaming for faster perceived response
6. **Message Actions** - Copy, edit, delete individual messages
7. **File Uploads** - Support for image/document analysis
8. **Export Chat** - Download conversation history
9. **Rate Limiting** - Implement per-user rate limits
10. **Analytics** - Track usage metrics and popular queries

## Security Considerations

### Current Security Measures

- ✅ Authentication required for all API calls
- ✅ Input validation with Zod schemas
- ✅ Environment variable for sensitive token
- ✅ Server-side API calls (token never exposed to client)
- ✅ Error messages don't leak sensitive information

### Recommended Additional Security

- [ ] Rate limiting per user/organization
- [ ] Content filtering for inappropriate prompts
- [ ] Audit logging of AI interactions
- [ ] Token rotation strategy
- [ ] Response caching to reduce API calls
- [ ] Cost monitoring and usage limits

## Testing

### Manual Testing Checklist

- [ ] Access without authentication redirects to login
- [ ] With token configured, chat interface loads
- [ ] Without token, shows configuration instructions
- [ ] Send message shows loading state
- [ ] Receive response displays correctly
- [ ] Conversation history maintains context
- [ ] Clear conversation resets history
- [ ] Error handling shows user-friendly messages
- [ ] Mobile responsive design works correctly
- [ ] Keyboard shortcuts function properly

### Testing Without Token

The UI gracefully handles missing token configuration:

1. Shows clear error message
2. Provides setup instructions
3. Links to GitHub PAT documentation
4. Suggests required steps to configure

## Troubleshooting

### Common Issues

**Issue:** "AI Assistant Not Configured" message

**Solution:** Add `COPILOT_GITHUB_TOKEN` to `.env.local` and restart server

---

**Issue:** "Unauthorized" error when accessing API

**Solution:** Ensure user is logged in, check NextAuth configuration

---

**Issue:** API returns 500 error

**Solution:** Check GitHub Models API status, verify token is valid

---

**Issue:** Messages not showing conversation context

**Solution:** Check browser console for errors, verify conversationHistory is being passed

---

**Issue:** UI not responsive on mobile

**Solution:** Verify viewport meta tag is set, check CSS classes for responsiveness

## Support Resources

- [GitHub Models Documentation](https://github.blog/2024-07-29-github-models-a-new-generation-of-ai-powered-development/)
- [Azure AI Inference SDK](https://github.com/Azure/azure-sdk-for-js/tree/main/sdk/ai/ai-inference-rest)
- [shadcn/ui Components](https://ui.shadcn.com/)
- [Next.js 16 Documentation](https://nextjs.org/docs)
- [GitHub PAT Guide](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)

## License

This feature is part of StormCom and follows the same license as the main project.
