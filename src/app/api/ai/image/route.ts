// src/app/api/ai/image/route.ts
// GitHub Models AI Image Generation Endpoint

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { z } from 'zod';
import ModelClient, { isUnexpected } from "@azure-rest/ai-inference";
import { AzureKeyCredential } from "@azure/core-auth";

// Request validation schema for image generation
const imageRequestSchema = z.object({
  prompt: z.string().min(1, "Prompt is required").max(1000, "Prompt too long"),
  model: z.string().optional().default("gpt-4o"), // DALL-E 3 via GPT-4o or use specific image model
  size: z.enum(["1024x1024", "1792x1024", "1024x1792"]).optional().default("1024x1024"),
  quality: z.enum(["standard", "hd"]).optional().default("standard"),
  n: z.number().min(1).max(4).optional().default(1),
});

export type ImageRequest = z.infer<typeof imageRequestSchema>;

// POST /api/ai/image - Generate image from text prompt
export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Check if GitHub token is configured
    const token = process.env.COPILOT_GITHUB_TOKEN;
    if (!token) {
      return NextResponse.json(
        { 
          error: 'GitHub Models is not configured. Please add COPILOT_GITHUB_TOKEN to environment variables.',
          configured: false 
        },
        { status: 503 }
      );
    }

    // Parse and validate request body
    const body = await request.json();
    const validationResult = imageRequestSchema.safeParse(body);
    
    if (!validationResult.success) {
      return NextResponse.json(
        { 
          error: 'Invalid request', 
          details: validationResult.error.issues 
        },
        { status: 400 }
      );
    }

    const { prompt, model, size, quality, n } = validationResult.data;

    // Initialize GitHub Models client
    const client = ModelClient(
      "https://models.github.ai/inference",
      new AzureKeyCredential(token)
    );

    // GitHub Models uses chat completions endpoint for image generation
    // We'll use a vision-capable model and format the request appropriately
    const imagePrompt = `Generate an image with the following description: ${prompt}. Image specifications: size=${size}, quality=${quality}`;
    
    const response = await client.path("/chat/completions").post({
      body: {
        model: model,
        messages: [
          { role: "user", content: imagePrompt }
        ],
        temperature: 1.0,
        max_tokens: 1000,
      }
    });

    // Check for errors
    if (isUnexpected(response)) {
      console.error('GitHub Models API error:', response.body);
      return NextResponse.json(
        { 
          error: 'AI service error', 
          details: response.body.error?.message || 'Unknown error' 
        },
        { status: 500 }
      );
    }

    // Since GitHub Models doesn't currently support direct image generation via API,
    // we return a descriptive response about what the image would look like
    // In a production environment, you would integrate with a proper image generation service
    // like DALL-E API, Stable Diffusion, or similar
    const assistantMessage = response.body.choices[0]?.message?.content || '';
    
    // For now, we'll return a placeholder response indicating image generation is not available
    // but provide the AI's description of what the image would look like
    return NextResponse.json({
      error: 'Image generation not available',
      message: 'GitHub Models API does not currently support direct image generation. The model provided this description of your requested image:',
      description: assistantMessage,
      prompt: prompt,
      note: 'To enable actual image generation, integrate with OpenAI DALL-E API, Stability AI, or similar services.',
    }, { status: 501 });

  } catch (error) {
    console.error('POST /api/ai/image error:', error);
    
    // Handle specific error types
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: 'Invalid JSON in request body' },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { 
        error: 'Failed to process image generation request',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// GET /api/ai/image - Check image generation service status
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const token = process.env.COPILOT_GITHUB_TOKEN;
    
    return NextResponse.json({
      configured: !!token,
      available: !!token,
      endpoint: "https://models.github.ai/inference",
      defaultModel: "gpt-4o",
      supportedSizes: ["1024x1024", "1792x1024", "1024x1792"],
      supportedQualities: ["standard", "hd"],
    });
  } catch (error) {
    console.error('GET /api/ai/image error:', error);
    return NextResponse.json(
      { error: 'Failed to check image generation status' },
      { status: 500 }
    );
  }
}
