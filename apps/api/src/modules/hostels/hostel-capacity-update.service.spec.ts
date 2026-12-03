import { HostelsService } from './hostels.service.js';
import { PrismaService } from '../../database/prisma.service.js';

function makeFixture(occupiedRoom?: string) {
  const floors = Array.from({ length: 3 }, (_, floorIndex) => ({
    id: `floor-${floorIndex + 1}`,
    number: floorIndex + 1,
    rooms: Array.from({ length: 4 }, (_, roomIndex) => {
      const number = String((floorIndex + 1) * 100 + roomIndex + 1);
      const occupied = number === occupiedRoom;
      return {
        id: `room-${number}`,
        number,
        beds: [
          {
            id: `bed-${number}-1`,
            label: '1',
            allocations: occupied
              ? [
                  {
                    id: 'allocation-1',
                    bookingId: 'booking-1',
                    status: 'ACTIVE',
                    endedAt: null,
                    student: { firstName: 'Rahul', lastName: 'Kumar' },
                  },
                ]
              : [],
          },
        ],
      };
    }),
  }));
  const tx = {
    hostel: {
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      findFirst: vi.fn().mockResolvedValue({
        id: 'hostel-1',
        buildings: [{ id: 'building-1', name: 'Main Building', floors }],
      }),
    },
    building: { create: vi.fn() },
    floor: {
      create: vi.fn(async ({ data }: { data: { number: number } }) => ({
        id: `floor-${data.number}`,
        number: data.number,
        rooms: [],
      })),
      deleteMany: vi.fn(),
    },
    room: {
      create: vi.fn(
        async ({
          data,
        }: {
          data: {
            number: string;
            floorId: string;
            beds: { create: { label: string }[] };
          };
        }) => ({
          id: `room-${data.number}`,
          number: data.number,
          beds: data.beds.create.map((bed, index) => ({
            id: `bed-${data.number}-${index + 1}`,
            ...bed,
            allocations: [],
          })),
        }),
      ),
      deleteMany: vi.fn(),
    },
    bed: { createMany: vi.fn(), findMany: vi.fn(), deleteMany: vi.fn() },
    bedAllocation: {
      findMany: vi.fn().mockResolvedValue([]),
      deleteMany: vi.fn(),
    },
    checkIn: { deleteMany: vi.fn() },
    checkOut: { deleteMany: vi.fn() },
    booking: { deleteMany: vi.fn() },
  };
  const prisma = {
    userRole: {
      findMany: vi.fn().mockResolvedValue([
        {
          organizationId: 'org-1',
          hostelId: null,
          role: { name: 'HOSTEL_ADMIN' },
        },
      ]),
    },
    $transaction: vi.fn(
      (callback: (transaction: typeof tx) => Promise<unknown>) => callback(tx),
    ),
    hostel: {
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      findFirst: vi.fn().mockResolvedValue({ id: 'hostel-1' }),
    },
  };
  return {
    tx,
    prisma,
    service: new HostelsService(prisma as unknown as PrismaService),
  };
}

describe('hostel capacity updates', () => {
  it('does not normalize existing capacity when the requested aggregate is unchanged', async () => {
    const { tx, service } = makeFixture();

    await service.updateForUser('admin-1', 'hostel-1', {
      name: 'Renamed Hall',
      floorsCount: 3,
      roomsPerFloor: 4,
      bedsPerRoom: 1,
    });

    expect(tx.room.create).not.toHaveBeenCalled();
    expect(tx.room.deleteMany).not.toHaveBeenCalled();
    expect(tx.hostel.updateMany).toHaveBeenCalledTimes(1);
  });

  it('adds only missing rooms when capacity grows from 3×4 to 4×5', async () => {
    const { tx, service } = makeFixture();
    await service.updateForUser('admin-1', 'hostel-1', {
      name: 'Expanded Hall',
      floorsCount: 4,
      roomsPerFloor: 5,
      bedsPerRoom: 1,
    });
    expect(
      tx.room.create.mock.calls.map(([args]) => args.data.number).sort(),
    ).toEqual(['105', '205', '305', '401', '402', '403', '404', '405']);
    expect(tx.room.deleteMany).not.toHaveBeenCalled();
    expect(tx.hostel.updateMany).toHaveBeenCalledTimes(1);
  });

  it('blocks a capacity decrease that would remove an occupied room and names its occupant', async () => {
    const { tx, service } = makeFixture('204');
    await expect(
      service.updateForUser('admin-1', 'hostel-1', { roomsPerFloor: 3 }),
    ).rejects.toThrow('204 is occupied by Rahul Kumar');
    expect(tx.hostel.updateMany).not.toHaveBeenCalled();
  });
});
