// src/app/api/ai/chat/route.ts
// GitHub Models AI Chat Endpoint

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { z } from 'zod';
import ModelClient, { isUnexpected } from "@azure-rest/ai-inference";
import { AzureKeyCredential } from "@azure/core-auth";

// Request validation schema
const chatRequestSchema = z.object({
  message: z.string().min(1, "Message is required").max(4000, "Message too long"),
  model: z.string().optional().default("meta-llama/Llama-3.2-11B-Vision-Instruct"),
  temperature: z.number().min(0).max(2).optional().default(1.0),
  maxTokens: z.number().min(1).max(4000).optional().default(1000),
  conversationHistory: z.array(z.object({
    role: z.enum(["user", "assistant", "system"]),
    content: z.string()
  })).optional().default([]),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;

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

    // Initialize GitHub Models client
    const client = ModelClient(
      "https://models.github.ai/inference",
      new AzureKeyCredential(token)
    );

    // Build messages array with conversation history
    const messages = [
      ...conversationHistory,
      { role: "user" as const, content: message }
    ];

    // Call GitHub Models API
    const response = await client.path("/chat/completions").post({
      body: {
        messages,
        model,
        temperature,
        max_tokens: maxTokens,
        top_p: 1.0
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

    // Extract response content
    const assistantMessage = response.body.choices[0]?.message?.content;
    
    if (!assistantMessage) {
      return NextResponse.json(
        { error: 'No response from AI model' },
        { status: 500 }
      );
    }

    // Return successful response
    return NextResponse.json({
      message: assistantMessage,
      model: response.body.model,
      usage: response.body.usage,
      finishReason: response.body.choices[0]?.finish_reason,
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
      endpoint: "https://models.github.ai/inference",
      defaultModel: "meta-llama/Llama-3.2-11B-Vision-Instruct",
    });
  } catch (error) {
    console.error('GET /api/ai/chat error:', error);
    return NextResponse.json(
      { error: 'Failed to check AI status' },
      { status: 500 }
    );
  }
}
