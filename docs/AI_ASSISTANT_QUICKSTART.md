# Quick Start Guide - AI Assistant

## Testing the AI Assistant Implementation

### Prerequisites
- Next.js development server running
- GitHub Personal Access Token with GitHub Models access
- User account for authentication

### Step 1: Configure Environment

Add your GitHub token to `.env.local`:

```bash
COPILOT_GITHUB_TOKEN="ghp_your_actual_github_token_here"
```

### Step 2: Start Development Server

```bash
npm run dev
```

Server will start at `http://localhost:3000`

### Step 3: Access the AI Assistant

1. Open browser and navigate to: `http://localhost:3000/dashboard/ai-assistant`
2. If not logged in, you'll be redirected to the login page
3. After login, you'll see the AI Assistant interface

### Step 4: Test the Chat Interface

#### Test Case 1: Empty State
- Upon first load, you should see:
  - Welcome message: "Start a Conversation"
  - Robot icon
  - Empty chat area
  - Message input field
  - Send button

#### Test Case 2: Send a Message
1. Type in the input field: "Can you explain the basics of machine learning?"
2. Press Enter or click the Send button
3. Expected behavior:
   - Your message appears in the chat with timestamp
   - Loading indicator shows "Thinking..."
   - AI response appears after processing
   - Conversation maintains context

#### Test Case 3: Conversation Context
1. Send: "Can you explain machine learning?"
2. Wait for response
3. Send follow-up: "Tell me more about supervised learning"
4. AI should understand context from previous message

#### Test Case 4: Clear Conversation
1. After sending several messages
2. Click "Clear" button in top-right
3. Chat history should reset
4. Empty state reappears

#### Test Case 5: No Token Configuration
1. Remove or comment out `COPILOT_GITHUB_TOKEN` from `.env.local`
2. Restart server
3. Navigate to AI Assistant
4. Should see configuration instructions with:
   - Warning alert
   - Setup steps
   - Link to GitHub PAT documentation

### API Testing with curl

#### Check Configuration Status
```bash
# Without authentication (should fail)
curl http://localhost:3000/api/ai/chat

# Expected: {"error":"Unauthorized"}
```

#### Test with Authentication (requires session cookie)
```bash
# Get status
curl -H "Cookie: next-auth.session-token=YOUR_SESSION_TOKEN" \
  http://localhost:3000/api/ai/chat

# Send message
curl -X POST \
  -H "Content-Type: application/json" \
  -H "Cookie: next-auth.session-token=YOUR_SESSION_TOKEN" \
  -d '{
    "message": "Hello, can you help me?",
    "temperature": 1.0,
    "maxTokens": 1000
  }' \
  http://localhost:3000/api/ai/chat
```

### Sample Test Messages

Try these messages to test different capabilities:

1. **General Knowledge:**
   - "Can you explain the basics of machine learning?"
   - "What is Next.js and how does it work?"
   - "Explain the difference between REST and GraphQL"

2. **Code Help:**
   - "How do I create a custom React hook?"
   - "Show me an example of TypeScript generics"
   - "What's the best way to handle errors in async functions?"

3. **Follow-up Questions:**
   - Initial: "What is machine learning?"
   - Follow-up: "Tell me more about supervised learning"
   - Follow-up: "Give me an example in Python"

4. **Long Responses:**
   - "Write a detailed explanation of microservices architecture"
   - "Explain the SOLID principles with examples"

### Expected Response Times

- Typical response: 2-5 seconds
- Longer responses (1000+ tokens): 5-10 seconds
- Network issues may cause longer delays

### Error Scenarios to Test

1. **Invalid Input:**
   - Empty message (button should be disabled)
   - Message > 4000 characters (should show error)

2. **Network Errors:**
   - Disconnect internet
   - Send message
   - Should show error toast

3. **API Errors:**
   - Invalid token
   - Rate limit exceeded
   - Should show friendly error message

### Browser Console Checks

Open DevTools Console and look for:

- No JavaScript errors
- API requests to `/api/ai/chat`
- Response data structure
- Token usage logs (in development)

### UI Responsiveness Test

1. **Desktop (1920x1080):**
   - Chat should be centered with max-width
   - Messages properly aligned
   - Input area fixed at bottom

2. **Tablet (768px):**
   - Layout should adjust
   - Touch-friendly buttons
   - Readable font sizes

3. **Mobile (375px):**
   - Full-width layout
   - Stack elements vertically
   - Optimized message bubbles

### Performance Checks

- [ ] Page loads in < 2 seconds
- [ ] No layout shift on load
- [ ] Smooth scrolling in chat
- [ ] No lag when typing
- [ ] Fast Refresh works during development

### Accessibility Checks

- [ ] Keyboard navigation works (Tab, Enter)
- [ ] Screen reader announces messages
- [ ] Focus indicators visible
- [ ] Color contrast meets WCAG standards
- [ ] Error messages are descriptive

### Security Checks

- [ ] API requires authentication
- [ ] Token never exposed to client
- [ ] Input is validated
- [ ] XSS protection in place
- [ ] CSRF token validation (if applicable)

## Troubleshooting

### Issue: "AI Assistant Not Configured"
**Solution:** Add `COPILOT_GITHUB_TOKEN` to `.env.local` and restart

### Issue: "Unauthorized" Error
**Solution:** Log in first, check NextAuth configuration

### Issue: Messages Not Sending
**Solution:** Check browser console for errors, verify API endpoint

### Issue: No Response from AI
**Solution:** Check GitHub Models API status, verify token validity

### Issue: Slow Responses
**Solution:** Normal for larger responses, check internet connection

## Success Criteria

✅ All test cases pass  
✅ No console errors  
✅ Smooth user experience  
✅ Error handling works correctly  
✅ Configuration detection accurate  
✅ Conversation context maintained  
✅ Responsive on all devices  
✅ Accessible to all users  

## Next Steps

After successful testing:

1. ✅ Commit changes
2. ✅ Update documentation
3. ✅ Create pull request
4. 🎉 Ship to production!

## Production Deployment Checklist

Before deploying to production:

- [ ] Set `COPILOT_GITHUB_TOKEN` in production environment
- [ ] Verify GitHub token has correct permissions
- [ ] Test with production database
- [ ] Set up monitoring for API usage
- [ ] Configure rate limiting (recommended)
- [ ] Review security settings
- [ ] Test error handling in production
- [ ] Monitor token usage and costs

## Support

For issues or questions:
- Check `docs/AI_ASSISTANT.md` for detailed documentation
- Review GitHub Models documentation
- Open an issue in the repository
- Contact the development team

---

**Happy Testing! 🚀**
