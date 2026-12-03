import { z } from 'zod';

const configuredRoomSchema = z
  .object({
    number: z.string().trim().min(1).max(40),
    roomType: z.string().trim().max(60).optional(),
    monthlyRoomPrice: z.number().min(0).max(99999999.99).optional(),
    monthlyBedPrice: z.number().min(0).max(99999999.99).optional(),
    bedsCount: z.number().int().min(1).max(8).default(1),
  })
  .strict();

const configuredFloorSchema = z
  .object({
    number: z.number().int().min(1).max(20),
    rooms: z.array(configuredRoomSchema).min(1).max(50),
  })
  .strict();

export const createHostelSchema = z
  .object({
    organizationId: z.string().uuid().optional(),
    name: z.string().trim().min(1).max(160),
    code: z
      .string()
      .trim()
      .min(1)
      .max(40)
      .regex(/^[A-Za-z0-9][A-Za-z0-9_-]*$/),
    address: z.string().trim().min(1).max(500).optional(),
    floorsCount: z.number().int().min(1).max(20).optional(),
    roomsPerFloor: z.number().int().min(1).max(50).optional(),
    bedsPerRoom: z.number().int().min(1).max(8).optional(),
    floors: z.array(configuredFloorSchema).min(1).max(20).optional(),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.floors) {
      if (
        value.floorsCount !== undefined ||
        value.roomsPerFloor !== undefined ||
        value.bedsPerRoom !== undefined
      ) {
        context.addIssue({
          code: 'custom',
          path: ['floors'],
          message:
            'Use either explicit floor configuration or capacity counts, not both',
        });
      }
      const floorNumbers = value.floors.map(({ number }) => number);
      if (new Set(floorNumbers).size !== floorNumbers.length) {
        context.addIssue({
          code: 'custom',
          path: ['floors'],
          message: 'Floor numbers must be unique',
        });
      }
      value.floors.forEach((floor, floorIndex) => {
        const roomNumbers = floor.rooms.map(({ number }) =>
          number.toLowerCase(),
        );
        if (new Set(roomNumbers).size !== roomNumbers.length) {
          context.addIssue({
            code: 'custom',
            path: ['floors', floorIndex, 'rooms'],
            message: 'Room numbers must be unique on each floor',
          });
        }
      });
    }
  });

export type CreateHostelDto = z.infer<typeof createHostelSchema>;
