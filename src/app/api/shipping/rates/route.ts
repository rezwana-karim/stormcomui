/**
 * Shipping Rates API
 * 
 * Calculate shipping rates for orders.
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { apiHandler } from '@/lib/api-middleware';

const calculateShippingSchema = z.object({
  destination: z.object({
    country: z.string().length(2),
    state: z.string().optional(),
    city: z.string(),
    zipCode: z.string(),
  }),
  weight: z.number().positive(), // in kg
  dimensions: z.object({
    length: z.number().positive(),
    width: z.number().positive(),
    height: z.number().positive(),
  }).optional(),
});

/**
 * POST /api/shipping/rates
 * Calculate shipping rates
 */
export const POST = apiHandler({}, async (request: NextRequest) => {
  const body = await request.json();
  const { destination, weight } = calculateShippingSchema.parse(body);

  // Mock shipping rates calculation
  const baseRate = 5.00;
  const perKgRate = 2.50;
  const internationalMultiplier = destination.country !== 'BD' ? 2.5 : 1;

  const rates = [
    {
      id: 'standard',
      name: 'Standard Shipping',
      carrier: 'Sundarban Courier',
      deliveryDays: destination.country === 'BD' ? '3-5' : '10-15',
      price: Number(((baseRate + weight * perKgRate) * internationalMultiplier * 100).toFixed(2)),
      currency: 'BDT',
    },
    {
      id: 'express',
      name: 'Express Shipping',
      carrier: 'SA Paribahan',
      deliveryDays: destination.country === 'BD' ? '1-2' : '5-7',
      price: Number(((baseRate + weight * perKgRate) * internationalMultiplier * 200).toFixed(2)),
      currency: 'BDT',
    },
    {
      id: 'overnight',
      name: 'Overnight Shipping',
      carrier: 'Pathao Express',
      deliveryDays: '1',
      price: Number(((baseRate + weight * perKgRate) * internationalMultiplier * 400).toFixed(2)),
      currency: 'BDT',
      available: destination.country === 'BD',
    },
  ].filter(rate => rate.available !== false);

  return NextResponse.json({ 
    rates,
    destination,
    calculatedAt: new Date().toISOString(),
  }, { status: 200 });
});

