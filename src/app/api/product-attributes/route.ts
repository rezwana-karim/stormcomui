import { NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api-middleware';
import { z } from 'zod';

// Simple in-memory store for development/demo purposes
// eslint-disable-next-line prefer-const -- Mutated in POST handler
let demoAttributes = [
  { id: '1', attributeId: '1', name: 'Color', value: 'Red' },
  { id: '2', attributeId: '2', name: 'Size', value: 'M' },
];

const createAttributeSchema = z.object({
  attributeId: z.string().optional(),
  name: z.string(),
  value: z.string(),
});

export const GET = apiHandler({}, async () => {
  return NextResponse.json({ attributes: demoAttributes });
});

export const POST = apiHandler({}, async (req: Request) => {
  const body = await req.json();
  const { attributeId, name, value } = createAttributeSchema.parse(body);
  
  const attr = {
    id: String(Date.now()),
    attributeId: attributeId || String(Date.now()),
    name: name || 'Custom',
    value: value || '',
  };
  demoAttributes.push(attr);
  return NextResponse.json({ attribute: attr }, { status: 201 });
});

