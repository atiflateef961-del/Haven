import { z } from 'zod';

export const allocateRoomSchema = z.object({
  studentId: z.string().uuid(),
  bedId: z.string().uuid(),
  startsAt: z.coerce.date(),
  notes: z.string().trim().max(1000).optional(),
}).strict();

export type AllocateRoomDto = z.infer<typeof allocateRoomSchema>;
