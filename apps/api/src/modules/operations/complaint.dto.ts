import { z } from 'zod';

export const createComplaintSchema = z.object({
  studentId: z.uuid().optional(),
  hostelId: z.uuid().optional(),
  roomId: z.uuid().optional(),
  title: z.string().trim().min(1).max(180),
  description: z.string().trim().min(1).max(4000),
  category: z.enum(['ROOM', 'MESS_FOOD', 'CLEANLINESS', 'STAFF_BEHAVIOR', 'INTERNET', 'WATER', 'OTHER']).default('OTHER'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).default('MEDIUM'),
  reportedBy: z.string().trim().max(180).nullable().optional(),
  reportedAt: z.iso.datetime({ offset: true }).optional(),
}).strict().refine((value) => Boolean(value.studentId || value.reportedBy?.trim() || !value.hostelId), 'Select a student or enter who reported this complaint');

export const updateComplaintSchema = z.object({
  status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']).optional(),
  assignedStaffId: z.uuid().nullable().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, 'At least one change is required');

export type CreateComplaintDto = z.infer<typeof createComplaintSchema>;
export type UpdateComplaintDto = z.infer<typeof updateComplaintSchema>;
