import { z } from 'zod';

const hostelCodeSchema = z.string().trim().min(1).max(40)
  .regex(/^[A-Za-z0-9][A-Za-z0-9_-]*$/);

export const updateHostelSchema = z.object({
  name: z.string().trim().min(1).max(160).optional(),
  code: hostelCodeSchema.optional(),
  address: z.string().trim().min(1).max(500).nullable().optional(),
  floorsCount: z.number().int().min(1).max(20).optional(),
  roomsPerFloor: z.number().int().min(1).max(50).optional(),
  bedsPerRoom: z.number().int().min(1).max(8).optional(),
}).strict().refine((value) => Object.values(value).some((field) => field !== undefined), {
  message: 'At least one hostel field must be provided',
});

export type UpdateHostelDto = z.infer<typeof updateHostelSchema>;

export const hostelIdSchema = z.string().uuid();

export const hostelCapacitySchema = z.object({
  floorsCount: z.number().int().min(1).max(20),
  roomsPerFloor: z.number().int().min(1).max(50),
  bedsPerRoom: z.number().int().min(1).max(8),
}).strict();
export type HostelCapacityDto = z.infer<typeof hostelCapacitySchema>;
