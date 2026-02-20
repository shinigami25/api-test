import { z } from 'zod';

export const createProductSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  description: z.string().max(1000).optional(),
  price: z.number().positive('Price must be greater than 0'),
  stock: z.number().int().min(0, 'Stock cannot be negative'),
  category: z.string().max(100).optional(),
  isActive: z.boolean().optional().default(true),
});

export const updateProductSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().max(1000).optional(),
  price: z.number().positive('Price must be greater than 0').optional(),
  stock: z.number().int().min(0, 'Stock cannot be negative').optional(),
  category: z.string().max(100).optional(),
  isActive: z.boolean().optional(),
});

export const productIdSchema = z.object({
  id: z.string().min(1, 'Product ID is required'),
});

export const dbQuerySchema = z.object({
  db: z.enum(['pg', 'mongo']).optional().default('pg'),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type DbType = z.infer<typeof dbQuerySchema>['db'];
