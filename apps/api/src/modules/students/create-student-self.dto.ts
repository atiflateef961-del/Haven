import { z } from 'zod';

export const createStudentSelfSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(320),
  phone: z.string().trim().min(1).max(32).optional(),
  hostelPreference: z.string().trim().min(1).max(180).optional(),
  roomPreference: z.string().trim().min(1).max(80).optional(),
  educationInstitution: z.string().trim().min(1).max(180).optional(),
  educationProgram: z.string().trim().min(1).max(180).optional(),
  educationYear: z.string().trim().min(1).max(40).optional(),
}).strict();

export type CreateStudentSelfDto = z.infer<typeof createStudentSelfSchema>;
