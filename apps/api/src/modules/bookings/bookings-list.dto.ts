import { z } from 'zod';

const positiveInteger = z.coerce.number().int().min(1);
const calendarDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}, 'Expected a valid calendar date');

export const bookingsListSchema = z.object({
  page: positiveInteger.max(1_000_000).default(1),
  pageSize: positiveInteger.max(100).default(25),
  status: z.enum(['all', 'active', 'upcoming', 'completed', 'cancelled']).default('all'),
  hostelId: z.string().uuid().optional(),
  search: z.string().trim().max(120).default(''),
  dateFrom: calendarDate.optional(),
  dateTo: calendarDate.optional(),
}).strict().refine((value) => !value.dateFrom || !value.dateTo || value.dateFrom <= value.dateTo, {
  message: 'dateFrom must be on or before dateTo', path: ['dateTo'],
});

export type BookingsListDto = z.infer<typeof bookingsListSchema>;
