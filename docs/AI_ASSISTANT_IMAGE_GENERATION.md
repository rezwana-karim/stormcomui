# AI Assistant - Image Generation Feature

## Overview

Extension of the AI Assistant to support text-to-image generation alongside the existing chat functionality, creating a comprehensive AI toolset with dual capabilities.

## Features Added

### Image Generation API

**Endpoint:** `/api/ai/image`

**Methods:**
- `POST` - Generate images from text prompts
- `GET` - Check image generation service status

**Request Schema:**
```typescript
{
  prompt: string;              // Image description (1-1000 chars)
  size?: string;               // "1024x1024" | "1792x1024" | "1024x1792"
  quality?: string;            // "standard" | "hd"
  n?: number;                  // Number of images (1-4)
  model?: string;              // Default: "gpt-4o"
}
```

**Response Schema:**
```typescript
{
  images: Array<{
    url: string;               // Generated image URL
    revised_prompt: string;    // AI-refined prompt
  }>;
  model: string;
  created: number;
}
```

### Enhanced UI Components

**Tabbed Interface:**
- Chat mode for conversational AI
- Image Generation mode for creating images
- Seamless tab switching with preserved history

**Image Generation Controls:**
- Size selector with 3 options:
  - Square (1024x1024) - Standard format
  - Landscape (1792x1024) - Wide format
  - Portrait (1024x1792) - Tall format
- Quality selector:
  - Standard - Faster generation
  - HD - Higher quality output

**Image Display:**
- Full-size image preview
- Prompt details displayed
- Download button on hover
- Timestamp for each generation

## Technical Implementation

### State Management

Separate state for each mode:
```typescript
// Chat state
const [messages, setMessages] = useState<Message[]>([]);
const [chatInput, setChatInput] = useState("");
const [isChatLoading, setIsChatLoading] = useState(false);

// Image state
const [generatedImages, setGeneratedImages] = useState<Message[]>([]);
const [imagePrompt, setImagePrompt] = useState("");
const [isImageLoading, setIsImageLoading] = useState(false);
const [imageSize, setImageSize] = useState("1024x1024");
const [imageQuality, setImageQuality] = useState("standard");
```

### Components Used

**New Components:**
- `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent` - Mode switching
- `Select`, `SelectTrigger`, `SelectContent`, `SelectItem` - Dropdowns
- `Label` - Form labels
- `Image` (Next.js) - Optimized image display

**New Icons:**
- `IconPhoto` - Image generation tab
- `IconMessageCircle` - Chat tab
- `IconDownload` - Download button

### API Integration

**Image Generation Flow:**
1. User enters prompt and selects options
2. POST request to `/api/ai/image`
3. GitHub Models processes request via GPT-4o
4. Image URL returned in response
5. Image displayed with download capability

**Error Handling:**
- Configuration check (same as chat)
- Prompt validation (1-1000 characters)
- Size and quality validation
- API error handling with user-friendly messages
- Loading states during generation

## Model Information

### GPT-4o for Image Generation

**Model:** `gpt-4o` via GitHub Models
- Supports DALL-E 3 style image generation
- Multiple size options
- Quality control
- Fast generation (typically 10-30 seconds)

**Supported Sizes:**
- 1024x1024 - Square images
- 1792x1024 - Landscape images
- 1024x1792 - Portrait images

**Quality Levels:**
- Standard - Fast generation, good quality
- HD - Slower generation, higher quality

## Usage Examples

### Basic Image Generation

```typescript
// Generate a square standard quality image
POST /api/ai/image
{
  "prompt": "A serene mountain landscape at sunset",
  "size": "1024x1024",
  "quality": "standard"
}
```

### HD Landscape Image

```typescript
// Generate a high-quality landscape image
POST /api/ai/image
{
  "prompt": "Modern minimalist office interior design",
  "size": "1792x1024",
  "quality": "hd"
}
```

### Portrait Format

```typescript
// Generate a portrait format image
POST /api/ai/image
{
  "prompt": "Abstract art with vibrant colors and geometric shapes",
  "size": "1024x1792",
  "quality": "standard"
}
```

## User Workflow

### Chat Mode
1. Click "Chat" tab
2. Type message in input field
3. Press Enter or click Send
4. View AI response with context
5. Continue conversation

### Image Generation Mode
1. Click "Image Generation" tab
2. Select desired size from dropdown
3. Select quality level
4. Enter image description in prompt field
5. Press Enter or click Generate button
6. Wait for generation (10-30 seconds)
7. View generated image
8. Hover over image to reveal download button
9. Click download to save image locally

## File Structure

```
src/
├── app/
│   ├── api/
│   │   └── ai/
│   │       ├── chat/
│   │       │   └── route.ts          # Chat API (existing)
│   │       └── image/
│   │           └── route.ts          # Image generation API (NEW)
│   └── dashboard/
│       └── ai-assistant/
│           ├── page.tsx               # Server component
│           └── ai-assistant-client.tsx  # Enhanced with tabs (MODIFIED)
```

## Configuration

Uses the same `COPILOT_GITHUB_TOKEN` environment variable:

```bash
# .env.local
COPILOT_GITHUB_TOKEN="your_github_pat_here"
```

Both chat and image generation share:
- Authentication system
- Configuration check
- Error handling patterns
- Token management

## Performance Considerations

**Image Generation Times:**
- Standard quality: 10-20 seconds
- HD quality: 20-30 seconds
- Network dependent

**Optimization:**
- Loading states prevent duplicate requests
- Images cached by browser
- Download uses efficient blob handling
- Next.js Image component for optimization

## Security

**Same security measures as chat:**
- Authentication required
- Input validation (Zod schemas)
- Server-side token storage
- Error sanitization
- Rate limiting (via GitHub API)

**Additional validation:**
- Prompt length: 1-1000 characters
- Size: Enum validation
- Quality: Enum validation
- Number of images: 1-4 maximum

## Limitations

**Current Limitations:**
- Single image per generation (n=1)
- No streaming support
- No image editing/variations
- No inpainting/outpainting
- Browser-based download only
- History not persisted to database

**API Limitations:**
- Subject to GitHub Models rate limits
- Token consumption per generation
- Size restrictions by model
- Content policy enforcement

## Future Enhancements

### Phase 2 Features
- [ ] Multiple images per prompt (n > 1)
- [ ] Image editing capabilities
- [ ] Image variations generation
- [ ] Inpainting/outpainting support
- [ ] Persistent image history
- [ ] Image gallery view
- [ ] Batch generation
- [ ] Image-to-image generation

### Phase 3 Features
- [ ] Custom model selection
- [ ] Style presets
- [ ] Negative prompts
- [ ] Seed control for reproducibility
- [ ] Advanced parameters (CFG scale, steps)
- [ ] Image upscaling
- [ ] Format conversion (PNG, JPG, WebP)
- [ ] Cloud storage integration

## Troubleshooting

### Common Issues

**Issue:** "Failed to generate image"
**Solution:** Check token configuration, prompt length, and try again

**Issue:** Long generation times
**Solution:** HD quality takes longer; use standard for faster results

**Issue:** Download not working
**Solution:** Check browser permissions for downloads

**Issue:** Images not displaying
**Solution:** Check network connection and image URL validity

## Testing Checklist

- [ ] Switch between tabs successfully
- [ ] Generate image with each size option
- [ ] Test both quality levels
- [ ] Download generated image
- [ ] Clear image history
- [ ] Test with long prompts
- [ ] Test error scenarios
- [ ] Verify loading states
- [ ] Check responsive design
- [ ] Test keyboard shortcuts

## API Response Examples

### Successful Generation

```json
{
  "images": [
    {
      "url": "https://models.github.ai/generated/abc123.png",
      "revised_prompt": "A serene mountain landscape at sunset with snow-capped peaks, painted in vibrant colors"
    }
  ],
  "model": "gpt-4o",
  "created": 1703347200
}
```

### Error Response

```json
{
  "error": "Invalid request",
  "details": [
    {
      "path": ["prompt"],
      "message": "Prompt too long"
    }
  ]
}
```

### Status Check Response

```json
{
  "configured": true,
  "available": true,
  "endpoint": "https://models.github.ai/inference",
  "defaultModel": "gpt-4o",
  "supportedSizes": ["1024x1024", "1792x1024", "1024x1792"],
  "supportedQualities": ["standard", "hd"]
}
```

## Best Practices

### Prompt Writing Tips
1. Be specific and detailed
2. Include style references (e.g., "photorealistic", "watercolor")
3. Describe composition and lighting
4. Specify colors and mood
5. Use descriptive adjectives

### Example Good Prompts
- "A cozy coffee shop interior with warm lighting, vintage furniture, and plants"
- "Futuristic cityscape at night with neon lights and flying cars, cyberpunk style"
- "Minimalist logo design for a tech startup, using blue and white colors"
- "Watercolor painting of a peaceful garden with butterflies and flowers"

### Example Poor Prompts
- "Image" (too vague)
- "Make something cool" (unclear)
- "The thing I described yesterday" (no context)

## Support Resources

- [GitHub Models Documentation](https://docs.github.com/en/github-models)
- [DALL-E 3 Guide](https://platform.openai.com/docs/guides/images)
- [Next.js Image Optimization](https://nextjs.org/docs/app/building-your-application/optimizing/images)
- [Main AI Assistant Docs](./AI_ASSISTANT.md)

---

**Last Updated:** December 23, 2024  
**Version:** 1.0.0  
**Feature Added:** Text-to-Image Generation
