import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import type { CreateHostelDto } from './create-hostel.dto.js';
import type { UpdateHostelDto } from './update-hostel.dto.js';
import type { HostelCapacityDto } from './update-hostel.dto.js';

type HostelRoleAssignment = {
  organizationId: string | null;
  hostelId: string | null;
  role: { name: string };
};

@Injectable()
export class HostelsService {
  constructor(private readonly prisma: PrismaService) {}

  async listForUser(userId: string) {
    const assignments = (await this.prisma.userRole.findMany({
      where: {
        userId,
        role: { name: { in: ['SUPER_ADMIN', 'HOSTEL_ADMIN', 'WARDEN'] } },
      },
      select: {
        organizationId: true,
        hostelId: true,
        role: { select: { name: true } },
      },
    })) as HostelRoleAssignment[];

    const globalAccess = assignments.some(
      (assignment) =>
        assignment.role.name === 'SUPER_ADMIN' &&
        assignment.organizationId === null &&
        assignment.hostelId === null,
    );
    const organizationIds = new Set<string>();
    const hostelIds = new Set<string>();

    for (const assignment of assignments) {
      if (
        (assignment.role.name === 'HOSTEL_ADMIN' ||
          assignment.role.name === 'SUPER_ADMIN') &&
        assignment.organizationId &&
        !assignment.hostelId
      ) {
        organizationIds.add(assignment.organizationId);
      } else if (assignment.hostelId) {
        hostelIds.add(assignment.hostelId);
      }
    }

    if (!globalAccess && organizationIds.size === 0 && hostelIds.size === 0) {
      throw new ForbiddenException(
        'Hostel access is not assigned to this account',
      );
    }

    const hostels = await this.prisma.hostel.findMany({
      where: {
        organization: { archivedAt: null },
        archivedAt: null,
        ...(globalAccess
          ? {}
          : {
              OR: [
                ...(organizationIds.size > 0
                  ? [{ organizationId: { in: [...organizationIds] } }]
                  : []),
                ...(hostelIds.size > 0 ? [{ id: { in: [...hostelIds] } }] : []),
              ],
            }),
      },
      select: {
        id: true,
        organizationId: true,
        name: true,
        code: true,
        address: true,
        createdAt: true,
        organization: { select: { name: true } },
        buildings: {
          select: {
            name: true,
            floors: {
              select: {
                rooms: {
                  where: { archivedAt: null },
                  select: {
                    beds: {
                      where: { isActive: true },
                      select: {
                        id: true,
                        allocations: {
                          where: { status: 'ACTIVE', endedAt: null },
                          select: { id: true },
                          take: 1,
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      orderBy: [{ organization: { name: 'asc' } }, { name: 'asc' }],
    });
    const creatableOrganizationIds = new Set(
      assignments
        .filter(
          (assignment) =>
            assignment.role.name === 'HOSTEL_ADMIN' &&
            assignment.organizationId !== null &&
            assignment.hostelId === null,
        )
        .map((assignment) => assignment.organizationId as string),
    );
    const creatableOrganizations =
      globalAccess || creatableOrganizationIds.size > 0
        ? await this.prisma.organization.findMany({
            where: {
              archivedAt: null,
              ...(globalAccess
                ? {}
                : { id: { in: [...creatableOrganizationIds] } }),
            },
            select: { id: true, name: true },
            orderBy: { name: 'asc' },
          })
        : [];

    const manageableOrganizationIds = new Set(
      assignments
        .filter(
          (assignment) =>
            assignment.role.name === 'HOSTEL_ADMIN' &&
            assignment.organizationId !== null &&
            assignment.hostelId === null,
        )
        .map((assignment) => assignment.organizationId as string),
    );
    const manageableAssignedHostelIds = new Set(
      assignments
        .filter(
          (assignment) =>
            assignment.role.name === 'HOSTEL_ADMIN' &&
            assignment.hostelId !== null,
        )
        .map((assignment) => assignment.hostelId as string),
    );
    const manageableHostelIds = hostels
      .filter(
        (hostel) =>
          globalAccess ||
          manageableOrganizationIds.has(hostel.organizationId) ||
          manageableAssignedHostelIds.has(hostel.id),
      )
      .map((hostel) => hostel.id);

    const hostelsWithCounts = hostels.map((hostel) => {
      const buildings = hostel.buildings ?? [];
      const floors = buildings.flatMap((building) => building.floors);
      const rooms = floors.flatMap((floor) => floor.rooms);
      const beds = rooms.flatMap((room) => room.beds);
      const occupiedBeds = beds.filter(
        (bed) => bed.allocations.length > 0,
      ).length;
      const occupiedRooms = rooms.filter((room) =>
        room.beds.some((bed) => bed.allocations.length > 0),
      ).length;
      const mainBuilding =
        buildings.find((building) => building.name === 'Main Building') ??
        buildings[0];
      const capacityFloors = mainBuilding?.floors ?? [];
      return {
        ...hostel,
        buildingCount: buildings.length,
        floorsCount: floors.length,
        roomsCount: rooms.length,
        bedsCount: beds.length,
        occupiedRoomsCount: occupiedRooms,
        availableRoomsCount: rooms.length - occupiedRooms,
        occupiedBedsCount: occupiedBeds,
        availableBedsCount: beds.length - occupiedBeds,
        capacityFloorsCount: capacityFloors.length,
        capacityRoomsPerFloor: Math.max(
          0,
          ...capacityFloors.map((floor) => floor.rooms.length),
        ),
        capacityBedsPerRoom: Math.max(
          0,
          ...capacityFloors.flatMap((floor) =>
            floor.rooms.map((room) => room.beds.length),
          ),
        ),
      };
    });
    return {
      hostels: hostelsWithCounts,
      creatableOrganizations,
      manageableHostelIds,
    };
  }

  async createForUser(userId: string, input: CreateHostelDto) {
    const assignments = (await this.prisma.userRole.findMany({
      where: {
        userId,
        role: { name: { in: ['SUPER_ADMIN', 'HOSTEL_ADMIN'] } },
      },
      select: {
        organizationId: true,
        hostelId: true,
        role: { select: { name: true } },
      },
    })) as HostelRoleAssignment[];

    const globalAccess = assignments.some(
      (assignment) =>
        assignment.role.name === 'SUPER_ADMIN' &&
        assignment.organizationId === null &&
        assignment.hostelId === null,
    );
    const organizationIds = new Set(
      assignments
        .filter(
          (assignment) =>
            assignment.role.name === 'HOSTEL_ADMIN' &&
            assignment.organizationId !== null &&
            assignment.hostelId === null,
        )
        .map((assignment) => assignment.organizationId as string),
    );

    let organizationId = input.organizationId;
    if (!globalAccess) {
      if (organizationIds.size === 0) {
        throw new ForbiddenException(
          'Hostel creation is not assigned to this account',
        );
      }
      if (!organizationId && organizationIds.size === 1) {
        organizationId = [...organizationIds][0];
      }
      if (!organizationId) {
        throw new BadRequestException(
          'organizationId is required when more than one organization is assigned',
        );
      }
      if (!organizationIds.has(organizationId)) {
        throw new ForbiddenException(
          'Hostel creation is not assigned to this organization',
        );
      }
    }

    if (!organizationId) {
      throw new BadRequestException(
        'organizationId is required for a global administrator',
      );
    }

    const organization = await this.prisma.organization.findFirst({
      where: { id: organizationId, archivedAt: null },
      select: { id: true, name: true },
    });
    if (!organization)
      throw new NotFoundException('Active organization not found');

    const configuredFloors: Array<{
      number: number;
      rooms: Array<{ number: string; roomType?: string; monthlyRoomPrice?: number; monthlyBedPrice?: number; bedsCount: number }>;
    }> =
      input.floors ??
      Array.from({ length: input.floorsCount ?? 1 }, (_, floorIndex) => {
        const number = floorIndex + 1;
        return {
          number,
          rooms: Array.from(
            { length: input.roomsPerFloor ?? 1 },
            (_, roomIndex) => ({
              number: String(number * 100 + roomIndex + 1),
              bedsCount: input.bedsPerRoom ?? 1,
            }),
          ),
        };
      });

    try {
      return await this.prisma.hostel.create({
        data: {
          organizationId: organization.id,
          name: input.name,
          code: input.code.toUpperCase(),
          address: input.address,
          buildings: {
            create: {
              name: 'Main Building',
              floors: {
                create: configuredFloors.map((floor) => ({
                  number: floor.number,
                  rooms: {
                    create: floor.rooms.map((room) => ({
                      number: room.number,
                      ...(room.roomType ? { roomType: room.roomType } : {}),
                      ...(room.monthlyRoomPrice !== undefined ? { monthlyRoomPrice: room.monthlyRoomPrice } : {}),
                      ...(room.monthlyBedPrice !== undefined && room.bedsCount > 1 ? { monthlyBedPrice: room.monthlyBedPrice } : {}),
                      beds: {
                        create: Array.from(
                          { length: room.bedsCount },
                          (_, bedIndex) => ({
                            label: String(bedIndex + 1),
                          }),
                        ),
                      },
                    })),
                  },
                })),
              },
            },
          },
        },
        select: {
          id: true,
          organizationId: true,
          name: true,
          code: true,
          address: true,
          createdAt: true,
          organization: { select: { name: true } },
        },
      });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'A hostel with this code already exists in the organization',
        );
      }
      throw error;
    }
  }

  async updateForUser(
    userId: string,
    hostelId: string,
    input: UpdateHostelDto,
  ) {
    const assignments = (await this.prisma.userRole.findMany({
      where: {
        userId,
        role: { name: { in: ['SUPER_ADMIN', 'HOSTEL_ADMIN'] } },
      },
      select: {
        organizationId: true,
        hostelId: true,
        role: { select: { name: true } },
      },
    })) as HostelRoleAssignment[];

    const globalAccess = assignments.some(
      (assignment) =>
        assignment.role.name === 'SUPER_ADMIN' &&
        assignment.organizationId === null &&
        assignment.hostelId === null,
    );
    const organizationIds = new Set<string>();
    const assignedHostelIds = new Set<string>();
    for (const assignment of assignments) {
      if (assignment.role.name !== 'HOSTEL_ADMIN') continue;
      if (assignment.organizationId && !assignment.hostelId) {
        organizationIds.add(assignment.organizationId);
      } else if (assignment.hostelId) {
        assignedHostelIds.add(assignment.hostelId);
      }
    }

    if (
      !globalAccess &&
      organizationIds.size === 0 &&
      assignedHostelIds.size === 0
    ) {
      throw new NotFoundException('Hostel not found');
    }

    const scopeFilter = globalAccess
      ? {}
      : {
          OR: [
            ...(organizationIds.size > 0
              ? [{ organizationId: { in: [...organizationIds] } }]
              : []),
            ...(assignedHostelIds.size > 0
              ? [{ id: { in: [...assignedHostelIds] } }]
              : []),
          ],
        };
    const where = {
      id: hostelId,
      archivedAt: null,
      organization: { is: { archivedAt: null } },
      ...scopeFilter,
    };
    const data = {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.code !== undefined ? { code: input.code.toUpperCase() } : {}),
      ...(input.address !== undefined ? { address: input.address } : {}),
    };

    try {
      return await this.prisma.$transaction(async (transaction) => {
        if (
          input.floorsCount !== undefined ||
          input.roomsPerFloor !== undefined ||
          input.bedsPerRoom !== undefined
        ) {
          await this.resizeCapacity(transaction, where, input);
        }
        if (Object.keys(data).length > 0) {
          const updated = await transaction.hostel.updateMany({ where, data });
          if (updated.count === 0)
            throw new NotFoundException('Hostel not found');
        }

        return transaction.hostel.findFirst({
          where: { id: hostelId },
          select: {
            id: true,
            organizationId: true,
            name: true,
            code: true,
            address: true,
            createdAt: true,
            organization: { select: { name: true } },
          },
        });
      });
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'A hostel with this code already exists in the organization',
        );
      }
      throw error;
    }
  }

  async previewCapacityForUser(
    userId: string,
    hostelId: string,
    input: HostelCapacityDto,
  ) {
    const directory = await this.listForUser(userId);
    if (!directory.manageableHostelIds.includes(hostelId))
      throw new NotFoundException('Hostel not found');
    const previewBedsSelect = {
      select: {
        id: true,
        label: true,
        allocations: {
          select: {
            bookingId: true,
            status: true,
            endedAt: true,
            student: { select: { firstName: true, lastName: true } },
          },
        },
      },
    };
    const previewRoomsSelect = {
      select: { id: true, number: true, beds: previewBedsSelect },
    };
    const hostel = await this.prisma.hostel.findFirst({
      where: { id: hostelId, archivedAt: null },
      select: {
        buildings: {
          select: {
            name: true,
            floors: { select: { number: true, rooms: previewRoomsSelect } },
          },
        },
      },
    });
    if (!hostel) throw new NotFoundException('Hostel not found');
    const building =
      hostel.buildings.find((item) => item.name === 'Main Building') ??
      hostel.buildings[0];
    const floors = building?.floors ?? [];
    const removedRooms = floors.flatMap((floor) =>
      floor.number > input.floorsCount
        ? floor.rooms
        : [...floor.rooms]
            .sort((a, b) => Number(b.number) - Number(a.number))
            .slice(0, Math.max(0, floor.rooms.length - input.roomsPerFloor)),
    );
    const removedBeds = floors
      .filter((floor) => floor.number <= input.floorsCount)
      .flatMap((floor) =>
        floor.rooms
          .filter((room) => !removedRooms.some((item) => item.id === room.id))
          .flatMap((room) =>
            [...room.beds]
              .sort((a, b) => Number(b.label) - Number(a.label))
              .slice(0, Math.max(0, room.beds.length - input.bedsPerRoom)),
          ),
      );
    const affectedRooms = [
      ...removedRooms,
      ...removedBeds
        .map((bed) =>
          floors
            .flatMap((floor) => floor.rooms)
            .find((room) => room.beds.some((item) => item.id === bed.id))!,
        )
        .filter(Boolean),
    ];
    const activeOccupants = [
      ...new Set(
        affectedRooms.flatMap((room) =>
          room.beds.flatMap((bed) =>
            bed.allocations
              .filter(
                (allocation) =>
                  allocation.status === 'ACTIVE' && allocation.endedAt === null,
              )
              .map(
                (allocation) =>
                  `Room ${room.number}: ${allocation.student.firstName} ${allocation.student.lastName}`,
              ),
          ),
        ),
      ),
    ];
    const deletedRoomIds = new Set(removedRooms.map((room) => room.id));
    const deletedBedIds = new Set(removedBeds.map((bed) => bed.id));
    const bookingIds = new Set(
      floors.flatMap((floor) =>
        floor.rooms
          .filter((room) => deletedRoomIds.has(room.id))
          .flatMap((room) =>
            room.beds.flatMap((bed) =>
              bed.allocations
                .map((allocation) => allocation.bookingId)
                .filter(Boolean),
            ),
          ),
      ),
    );
    for (const floor of floors)
      for (const room of floor.rooms)
        for (const bed of room.beds) {
          if (deletedBedIds.has(bed.id))
            for (const allocation of bed.allocations)
              if (allocation.bookingId) bookingIds.add(allocation.bookingId);
        }
    return {
      roomsToDelete: removedRooms.length,
      bedsToDelete: removedBeds.length,
      bookingRecordsToDelete: bookingIds.size,
      activeOccupants,
    };
  }

  private async resizeCapacity(
    transaction: Prisma.TransactionClient,
    hostelWhere: Prisma.HostelWhereInput,
    input: UpdateHostelDto,
  ) {
    const bedsSelect = {
      select: {
        id: true,
        label: true,
        allocations: {
          where: { status: 'ACTIVE' as const, endedAt: null },
          select: {
            id: true,
            bookingId: true,
            status: true,
            endedAt: true,
            student: { select: { firstName: true, lastName: true } },
          },
        },
      },
    };
    const roomsSelect = {
      select: { id: true, number: true, beds: bedsSelect },
    };
    const floorsSelect = {
      select: { id: true, number: true, rooms: roomsSelect },
    };
    const hostel = await transaction.hostel.findFirst({
      where: hostelWhere,
      select: {
        id: true,
        buildings: { select: { id: true, name: true, floors: floorsSelect } },
      },
    });
    if (!hostel) throw new NotFoundException('Hostel not found');
    let building =
      hostel.buildings.find((item) => item.name === 'Main Building') ??
      hostel.buildings[0];
    if (!building)
      building = await transaction.building.create({
        data: { hostelId: hostel.id, name: 'Main Building' },
        select: { id: true, name: true, floors: floorsSelect },
      });
    const floorTarget = input.floorsCount ?? building.floors.length;
    const roomsTarget =
      input.roomsPerFloor ??
      Math.max(1, ...building.floors.map((floor) => floor.rooms.length));
    const bedsTarget =
      input.bedsPerRoom ??
      Math.max(
        1,
        ...building.floors.flatMap((floor) =>
          floor.rooms.map((room) => room.beds.length),
        ),
      );
    const currentRoomsTarget = Math.max(
      0,
      ...building.floors.map((floor) => floor.rooms.length),
    );
    const currentBedsTarget = Math.max(
      0,
      ...building.floors.flatMap((floor) =>
        floor.rooms.map((room) => room.beds.length),
      ),
    );
    if (
      floorTarget === building.floors.length &&
      roomsTarget === currentRoomsTarget &&
      bedsTarget === currentBedsTarget
    ) {
      return;
    }
    const floorByNumber = new Map(
      building.floors.map((floor) => [floor.number, floor]),
    );
    const roomsToRemove = building.floors.flatMap((floor) =>
      floor.number > floorTarget
        ? floor.rooms
        : [...floor.rooms]
            .sort((a, b) => Number(b.number) - Number(a.number))
            .slice(0, Math.max(0, floor.rooms.length - roomsTarget)),
    );
    const occupied = roomsToRemove.flatMap((room) =>
      room.beds.flatMap((bed) =>
        bed.allocations.map(
          (allocation) =>
            `${room.number} is occupied by ${allocation.student.firstName} ${allocation.student.lastName}`,
        ),
      ),
    );
    if (occupied.length)
      throw new ConflictException(
        `Cannot reduce hostel capacity: ${occupied.join(', ')}`,
      );
    await this.removeCapacityRooms(transaction, roomsToRemove);
    const floorsToRemove = building.floors.filter(
      (floor) => floor.number > floorTarget,
    );
    if (floorsToRemove.length)
      await transaction.floor.deleteMany({
        where: { id: { in: floorsToRemove.map((floor) => floor.id) } },
      });

    for (let floorNumber = 1; floorNumber <= floorTarget; floorNumber += 1) {
      let floor = floorByNumber.get(floorNumber);
      if (!floor)
        floor = await transaction.floor.create({
          data: { buildingId: building.id, number: floorNumber },
          select: { id: true, number: true, rooms: roomsSelect },
        });
      const existingRooms = floor.rooms.filter(
        (room) => !roomsToRemove.some((removed) => removed.id === room.id),
      );
      const sortedRooms = [...existingRooms].sort(
        (a, b) => Number(a.number) - Number(b.number),
      );
      while (sortedRooms.length < roomsTarget) {
        const lastNumber = Math.max(
          floorNumber * 100,
          ...sortedRooms.map((room) => Number(room.number) || 0),
        );
        const room = await transaction.room.create({
          data: {
            floorId: floor.id,
            number: String(lastNumber + 1),
            beds: {
              create: Array.from({ length: bedsTarget }, (_, index) => ({
                label: String(index + 1),
              })),
            },
          },
          select: { id: true, number: true, beds: bedsSelect },
        });
        sortedRooms.push(room);
      }
      for (const room of sortedRooms) {
        const keepBeds = [...room.beds].sort(
          (a, b) => Number(a.label) - Number(b.label),
        );
        const occupiedBeds = keepBeds.filter(
          (bed) => bed.allocations.length > 0,
        );
        if (occupiedBeds.length > bedsTarget)
          throw new ConflictException(
            `Cannot reduce beds in Room ${room.number}: ${occupiedBeds.map((bed) => `${bed.allocations[0].student.firstName} ${bed.allocations[0].student.lastName}`).join(', ')} is occupying the extra bed(s).`,
          );
        const toRemove = keepBeds
          .slice(bedsTarget)
          .filter((bed) => !bed.allocations.length);
        await this.removeCapacityBeds(transaction, toRemove);
        const missing = Math.max(0, bedsTarget - keepBeds.length);
        if (missing)
          await transaction.bed.createMany({
            data: Array.from({ length: missing }, (_, index) => ({
              roomId: room.id,
              label: String(keepBeds.length + index + 1),
            })),
          });
      }
    }
  }

  private async removeCapacityRooms(
    transaction: Prisma.TransactionClient,
    rooms: { id: string; beds: { id: string }[] }[],
  ) {
    await this.removeCapacityBeds(
      transaction,
      rooms.flatMap((room) => room.beds),
    );
    if (rooms.length)
      await transaction.room.deleteMany({
        where: { id: { in: rooms.map((room) => room.id) } },
      });
  }

  private async removeCapacityBeds(
    transaction: Prisma.TransactionClient,
    beds: { id: string }[],
  ) {
    if (!beds.length) return;
    const allocations = await transaction.bedAllocation.findMany({
      where: { bedId: { in: beds.map((bed) => bed.id) } },
      select: { id: true, bookingId: true },
    });
    const allocationIds = allocations.map((allocation) => allocation.id);
    const bookingIds = [
      ...new Set(
        allocations
          .map((allocation) => allocation.bookingId)
          .filter((id): id is string => id !== null),
      ),
    ];
    if (allocationIds.length) {
      await transaction.checkOut.deleteMany({
        where: { allocationId: { in: allocationIds } },
      });
      await transaction.checkIn.deleteMany({
        where: { allocationId: { in: allocationIds } },
      });
      await transaction.bedAllocation.deleteMany({
        where: { id: { in: allocationIds } },
      });
    }
    if (bookingIds.length)
      await transaction.booking.deleteMany({
        where: { id: { in: bookingIds }, allocations: { none: {} } },
      });
    await transaction.bed.deleteMany({
      where: { id: { in: beds.map((bed) => bed.id) } },
    });
  }

  async archiveForUser(userId: string, hostelId: string) {
    const assignments = (await this.prisma.userRole.findMany({
      where: {
        userId,
        role: { name: { in: ['SUPER_ADMIN', 'HOSTEL_ADMIN'] } },
      },
      select: {
        organizationId: true,
        hostelId: true,
        role: { select: { name: true } },
      },
    })) as HostelRoleAssignment[];

    const globalAccess = assignments.some(
      (assignment) =>
        assignment.role.name === 'SUPER_ADMIN' &&
        assignment.organizationId === null &&
        assignment.hostelId === null,
    );
    const organizationIds = new Set<string>();
    const assignedHostelIds = new Set<string>();
    for (const assignment of assignments) {
      if (assignment.role.name !== 'HOSTEL_ADMIN') continue;
      if (assignment.organizationId && !assignment.hostelId) {
        organizationIds.add(assignment.organizationId);
      } else if (assignment.hostelId) {
        assignedHostelIds.add(assignment.hostelId);
      }
    }

    if (
      !globalAccess &&
      organizationIds.size === 0 &&
      assignedHostelIds.size === 0
    ) {
      throw new NotFoundException('Hostel not found');
    }

    const scopeFilter = globalAccess
      ? {}
      : {
          OR: [
            ...(organizationIds.size > 0
              ? [{ organizationId: { in: [...organizationIds] } }]
              : []),
            ...(assignedHostelIds.size > 0
              ? [{ id: { in: [...assignedHostelIds] } }]
              : []),
          ],
        };
    const archived = await this.prisma.hostel.updateMany({
      where: {
        id: hostelId,
        archivedAt: null,
        organization: { is: { archivedAt: null } },
        ...scopeFilter,
      },
      data: { archivedAt: new Date() },
    });
    if (archived.count === 0) throw new NotFoundException('Hostel not found');
    return { status: 'archived' as const };
  }

  async deleteForUser(userId: string, hostelId: string) {
    const assignments = (await this.prisma.userRole.findMany({
      where: {
        userId,
        role: { name: { in: ['SUPER_ADMIN', 'HOSTEL_ADMIN'] } },
      },
      select: {
        organizationId: true,
        hostelId: true,
        role: { select: { name: true } },
      },
    })) as HostelRoleAssignment[];
    const globalAccess = assignments.some(
      (assignment) =>
        assignment.role.name === 'SUPER_ADMIN' &&
        assignment.organizationId === null &&
        assignment.hostelId === null,
    );
    const organizationIds = new Set(
      assignments
        .filter(
          (assignment) =>
            assignment.role.name === 'HOSTEL_ADMIN' &&
            assignment.organizationId &&
            !assignment.hostelId,
        )
        .map((assignment) => assignment.organizationId as string),
    );
    const assignedHostelIds = new Set(
      assignments
        .filter(
          (assignment) =>
            assignment.role.name === 'HOSTEL_ADMIN' && assignment.hostelId,
        )
        .map((assignment) => assignment.hostelId as string),
    );
    if (
      !globalAccess &&
      organizationIds.size === 0 &&
      assignedHostelIds.size === 0
    ) {
      throw new NotFoundException('Hostel not found');
    }
    const scopeFilter = globalAccess
      ? {}
      : {
          OR: [
            ...(organizationIds.size
              ? [{ organizationId: { in: [...organizationIds] } }]
              : []),
            ...(assignedHostelIds.size
              ? [{ id: { in: [...assignedHostelIds] } }]
              : []),
          ],
        };

    return this.prisma.$transaction(async (transaction) => {
      const hostel = await transaction.hostel.findFirst({
        where: {
          id: hostelId,
          archivedAt: null,
          organization: { is: { archivedAt: null } },
          ...scopeFilter,
        },
        select: {
          id: true,
          buildings: {
            select: {
              id: true,
              floors: {
                select: {
                  id: true,
                  rooms: {
                    select: {
                      id: true,
                      beds: {
                        select: {
                          id: true,
                          allocations: {
                            select: {
                              id: true,
                              bookingId: true,
                              status: true,
                              endedAt: true,
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          messSchedules: { select: { id: true } },
        },
      });
      if (!hostel) throw new NotFoundException('Hostel not found');
      const buildings = hostel.buildings;
      const floors = buildings.flatMap((building) => building.floors);
      const rooms = floors.flatMap((floor) => floor.rooms);
      const beds = rooms.flatMap((room) => room.beds);
      const allocations = beds.flatMap((bed) => bed.allocations);
      if (
        allocations.some(
          (allocation) =>
            allocation.status === 'ACTIVE' && allocation.endedAt === null,
        )
      ) {
        throw new ConflictException(
          'This hostel has active stays. End or cancel them before deleting the hostel.',
        );
      }
      const allocationIds = allocations.map((allocation) => allocation.id);
      const bookingIds = [
        ...new Set(
          allocations.flatMap((allocation) =>
            allocation.bookingId ? [allocation.bookingId] : [],
          ),
        ),
      ];
      const scheduleIds = hostel.messSchedules.map((schedule) => schedule.id);
      const bedIds = beds.map((bed) => bed.id);
      const roomIds = rooms.map((room) => room.id);
      const floorIds = floors.map((floor) => floor.id);
      const buildingIds = buildings.map((building) => building.id);

      if (allocationIds.length) {
        await transaction.checkOut.deleteMany({
          where: { allocationId: { in: allocationIds } },
        });
        await transaction.checkIn.deleteMany({
          where: { allocationId: { in: allocationIds } },
        });
        await transaction.bedAllocation.deleteMany({
          where: { id: { in: allocationIds } },
        });
      }
      if (bookingIds.length)
        await transaction.booking.deleteMany({
          where: { id: { in: bookingIds }, allocations: { none: {} } },
        });
      if (bedIds.length)
        await transaction.bed.deleteMany({ where: { id: { in: bedIds } } });
      if (roomIds.length)
        await transaction.room.deleteMany({ where: { id: { in: roomIds } } });
      if (floorIds.length)
        await transaction.floor.deleteMany({ where: { id: { in: floorIds } } });
      if (buildingIds.length)
        await transaction.building.deleteMany({
          where: { id: { in: buildingIds } },
        });
      if (scheduleIds.length)
        await transaction.mealAttendance.deleteMany({
          where: { messScheduleId: { in: scheduleIds } },
        });
      await transaction.messSchedule.deleteMany({ where: { hostelId } });
      await transaction.staffHostel.deleteMany({ where: { hostelId } });
      await transaction.maintenanceRequest.deleteMany({ where: { hostelId } });
      await transaction.userRole.deleteMany({ where: { hostelId } });
      await transaction.hostel.delete({ where: { id: hostelId } });
      return { id: hostelId, status: 'deleted' as const };
    });
  }
}
