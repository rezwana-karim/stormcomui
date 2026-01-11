/**
 * Supplier Form Schema
 * Zod validation schema for supplier forms
 */

import { z } from 'zod';

export const supplierFormSchema = z.object({
  code: z.string().min(1, 'Code is required').max(50, 'Code must be 50 characters or less'),
  name: z.string().min(1, 'Name is required').max(255, 'Name must be 255 characters or less'),
  contactPerson: z.string().max(255).optional().or(z.literal('')),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  phone: z.string().max(50).optional().or(z.literal('')),
  address: z.string().optional().or(z.literal('')),
  taxId: z.string().max(100).optional().or(z.literal('')),
  paymentTermsDays: z.coerce.number().int().min(0, 'Must be 0 or greater').default(30),
  leadTimeDays: z.coerce.number().int().min(0, 'Must be 0 or greater').default(7),
  approvalStatus: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED']).default('PENDING'),
});

export type SupplierFormData = z.infer<typeof supplierFormSchema>;
