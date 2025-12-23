// src/app/api/ai/chat/route.ts
// GitHub Models AI Chat Endpoint (updated to use direct fetch + Bearer token)

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { z } from 'zod';

// Request validation schema
const chatRequestSchema = z.object({
  message: z.string().min(1, "Message is required").max(4000, "Message too long"),
  model: z.string().optional().default("gpt-4o-mini"),
  temperature: z.number().min(0).max(2).optional().default(1.0),
  maxTokens: z.number().min(1).max(4000).optional().default(1000),
  conversationHistory: z.array(z.object({
    role: z.enum(["user", "assistant", "system"]),
    content: z.string()
  })).optional().default([]),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;

const INFERENCE_ENDPOINT = "https://models.github.ai/inference";

// POST /api/ai/chat - Send message to GitHub Models AI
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

    // Check if GitHub token is configured (must be a GitHub token with inference access)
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
    const validationResult = chatRequestSchema.safeParse(body);
    
    if (!validationResult.success) {
      return NextResponse.json(
        { 
          error: 'Invalid request', 
          details: validationResult.error.issues 
        },
        { status: 400 }
      );
    }

    const { message, model, temperature, maxTokens, conversationHistory } = validationResult.data;

    // Build messages array with conversation history
    const messages = [
      ...conversationHistory,
      { role: "user" as const, content: message }
    ];

    // Use direct fetch to the GitHub Models inference endpoint with Bearer token
    const res = await fetch(INFERENCE_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // GitHub Models expects a Bearer token in Authorization header
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature,
        max_tokens: maxTokens,
        top_p: 1.0,
        stream: false
      }),
    });

    // Parse JSON response
    const json = await res.json();

    // If API returned an error
    if (!res.ok || json?.error) {
      console.error('GitHub Models API error:', json);
      // Provide the specific error message if available
      const messageDetail = json?.error?.message || json?.error || `HTTP ${res.status}`;
      // Common case: no_access -> surface as 403 with guidance
      if (json?.error?.code === 'no_access' || /no_access/i.test(messageDetail)) {
        return NextResponse.json(
          { 
            error: 'No access to requested model',
            details: messageDetail,
            guidance: 'Ensure your token has access to the specified model or choose a model your account can access.'
          },
          { status: 403 }
        );
      }

      return NextResponse.json(
        { 
          error: 'AI service error',
          details: messageDetail
        },
        { status: res.status >= 400 ? res.status : 500 }
      );
    }

    // Extract response content (support both chat-style and text-style responses)
    const assistantMessage =
      json?.choices?.[0]?.message?.content ??
      json?.choices?.[0]?.text ??
      null;
    
    if (!assistantMessage) {
      console.error('GitHub Models API returned no assistant content:', json);
      return NextResponse.json(
        { error: 'No response from AI model', details: json },
        { status: 500 }
      );
    }

    // Return successful response
    return NextResponse.json({
      message: assistantMessage,
      model: json.model,
      usage: json.usage,
      finishReason: json.choices?.[0]?.finish_reason,
    });

  } catch (error) {
    console.error('POST /api/ai/chat error:', error);
    
    // Handle specific error types
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: 'Invalid JSON in request body' },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { 
        error: 'Failed to process AI request',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// GET /api/ai/chat - Check AI service status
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
      endpoint: INFERENCE_ENDPOINT,
      defaultModel: "gpt-4o-mini",
      note: "If you get a 'no_access' error, your token may not have access to the requested model. Use a model you have access to or request access from GitHub."
    });
  } catch (error) {
    console.error('GET /api/ai/chat error:', error);
    return NextResponse.json(
      { error: 'Failed to check AI status' },
      { status: 500 }
    );
  }
}
