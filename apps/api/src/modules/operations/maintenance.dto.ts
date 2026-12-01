import { z } from 'zod';

export const createMaintenanceSchema = z.object({
  hostelId: z.uuid(), complaintId: z.uuid().nullable().optional(), assigneeId: z.uuid().nullable().optional(),
  title: z.string().trim().min(1).max(180), description: z.string().trim().min(1).max(2000),
  roomId: z.uuid().nullable().optional(), category: z.enum(['ELECTRICAL', 'PLUMBING', 'FURNITURE', 'INTERNET', 'CLEANING', 'OTHER']).default('OTHER'),
  location: z.string().trim().max(220).nullable().optional(), reportedBy: z.string().trim().max(180).nullable().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).default('MEDIUM'),
  scheduledAt: z.iso.datetime({ offset: true }).nullable().optional(), cost: z.coerce.number().min(0).max(9999999999.99).nullable().optional(),
}).strict();

export const updateMaintenanceSchema = z.object({
  status: z.enum(['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']).optional(),
  assigneeId: z.uuid().nullable().optional(),
  scheduledAt: z.iso.datetime({ offset: true }).nullable().optional(),
  cost: z.coerce.number().min(0).max(9999999999.99).nullable().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, 'At least one change is required');

export type CreateMaintenanceDto = z.infer<typeof createMaintenanceSchema>;
export type UpdateMaintenanceDto = z.infer<typeof updateMaintenanceSchema>;
