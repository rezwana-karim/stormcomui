// src/app/api/attributes/[id]/route.ts
// Individual Attribute API - Get, update, delete

import { NextRequest, NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-middleware';
import { AttributeService } from '@/lib/services/attribute.service';
import { cuidSchema } from '@/lib/validation-utils';
import { z } from 'zod';

const updateAttributeSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  values: z.array(z.string().min(1).max(50)).optional(),
});

// GET /api/attributes/[id] - Get attribute by ID
export const GET = apiHandler({}, async (request: NextRequest, context?: { params: Promise<{ id: string }> }) => {
  const { id } = await (context?.params || Promise.resolve({ id: '' }));
  const validId = cuidSchema.parse(id);

  console.log('GET /api/attributes/[id] resolved id:', validId);
  const attributeService = AttributeService.getInstance();
  const attribute = await attributeService.getAttributeById(validId);

  if (!attribute) {
    return NextResponse.json(
      { error: 'Attribute not found' },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: attribute });
});

// PATCH /api/attributes/[id] - Update attribute
export const PATCH = apiHandler({}, async (request: NextRequest, context?: { params: Promise<{ id: string }> }) => {
  const body = await request.json();
  const validatedData = updateAttributeSchema.parse(body);

  const { id } = await (context?.params || Promise.resolve({ id: '' }));
  const validId = cuidSchema.parse(id);

  const attributeService = AttributeService.getInstance();
  const attribute = await attributeService.updateAttribute(
    validId,
    validatedData
  );

  return NextResponse.json({
    data: attribute,
    message: 'Attribute updated successfully',
  });
});

// DELETE /api/attributes/[id] - Delete attribute
export const DELETE = apiHandler({}, async (request: NextRequest, context?: { params: Promise<{ id: string }> }) => {
  const { id } = await (context?.params || Promise.resolve({ id: '' }));
  const validId = cuidSchema.parse(id);

  const attributeService = AttributeService.getInstance();
  await attributeService.deleteAttribute(validId);

  return NextResponse.json({
    message: 'Attribute deleted successfully',
  });
});
          { status: 404 }
        );
      }
      if (error.message.includes('used in')) {
        return NextResponse.json(
          { error: error.message },
          { status: 409 }
        );
      }
    }

    return NextResponse.json(
      { error: 'Failed to delete attribute' },
      { status: 500 }
    );
  }
}
