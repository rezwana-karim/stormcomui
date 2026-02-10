/**
 * GET /api/themes - Retrieve available themes for store customization
 */

import { NextRequest } from 'next/server';
import { apiHandler, createSuccessResponse } from '@/lib/api-middleware';

const themes = [
  {
    id: 'default',
    name: 'Default',
    description: 'Clean and modern default theme',
    previewImage: '/themes/default-preview.jpg',
    isPremium: false,
    colors: { primary: '#000000', secondary: '#666666', accent: '#0070f3', background: '#ffffff', text: '#000000' },
    fonts: { heading: 'Inter', body: 'Inter' },
    features: ['responsive', 'accessible', 'dark-mode'],
  },
  {
    id: 'modern',
    name: 'Modern',
    description: 'Sleek and minimalist design',
    previewImage: '/themes/modern-preview.jpg',
    isPremium: false,
    colors: { primary: '#1a1a1a', secondary: '#4a4a4a', accent: '#ff6b6b', background: '#f8f8f8', text: '#1a1a1a' },
    fonts: { heading: 'Poppins', body: 'Roboto' },
    features: ['responsive', 'accessible', 'animations'],
  },
];

export const GET = apiHandler(
  { permission: 'themes:read' },
  async (_request: NextRequest) => {
    return createSuccessResponse({ data: themes, meta: { total: themes.length } });
  }
);

