import { createHostelSchema } from './create-hostel.dto.js';

describe('createHostelSchema', () => {
  const validInput = { name: 'North Hall', code: 'NH-1' };

  it('accepts valid hostel fields and an optional organization selector', () => {
    expect(
      createHostelSchema.safeParse({
        ...validInput,
        organizationId: 'e91db84a-4bcb-4be9-aae0-7f07f1e99a35',
        address: '12 North Road',
      }).success,
    ).toBe(true);
  });

  it('trims the display name and validates code format and length', () => {
    expect(
      createHostelSchema.parse({ name: ' North Hall ', code: ' nh-1 ' }).name,
    ).toBe('North Hall');
    expect(
      createHostelSchema.safeParse({ ...validInput, code: 'north hall' })
        .success,
    ).toBe(false);
    expect(
      createHostelSchema.safeParse({ ...validInput, code: 'N'.repeat(41) })
        .success,
    ).toBe(false);
  });

  it('rejects empty names, malformed organization IDs, and unknown fields', () => {
    expect(
      createHostelSchema.safeParse({ ...validInput, name: ' ' }).success,
    ).toBe(false);
    expect(
      createHostelSchema.safeParse({ ...validInput, organizationId: 'org-one' })
        .success,
    ).toBe(false);
    expect(
      createHostelSchema.safeParse({ ...validInput, status: 'ACTIVE' }).success,
    ).toBe(false);
  });

  it('accepts an explicit floor and room configuration', () => {
    expect(
      createHostelSchema.parse({
        ...validInput,
        floors: [
          {
            number: 1,
            rooms: [{ number: '101', roomType: 'Double', bedsCount: 2 }],
          },
        ],
      }).floors,
    ).toEqual([
      {
        number: 1,
        rooms: [{ number: '101', roomType: 'Double', bedsCount: 2 }],
      },
    ]);
  });

  it('accepts optional non-negative monthly room and per-bed prices', () => {
    expect(createHostelSchema.safeParse({
      ...validInput,
      floors: [{
        number: 1,
        rooms: [{ number: '101', bedsCount: 2, monthlyRoomPrice: 15000, monthlyBedPrice: 8000 }],
      }],
    }).success).toBe(true);
    expect(createHostelSchema.safeParse({
      ...validInput,
      floors: [{ number: 1, rooms: [{ number: '101', monthlyBedPrice: -1 }] }],
    }).success).toBe(false);
  });

  it('rejects duplicate floor numbers, duplicate room numbers on a floor, and mixed configuration modes', () => {
    expect(
      createHostelSchema.safeParse({
        ...validInput,
        floors: [
          { number: 1, rooms: [{ number: '101' }] },
          { number: 1, rooms: [{ number: '201' }] },
        ],
      }).success,
    ).toBe(false);
    expect(
      createHostelSchema.safeParse({
        ...validInput,
        floors: [{ number: 1, rooms: [{ number: '101' }, { number: '101' }] }],
      }).success,
    ).toBe(false);
    expect(
      createHostelSchema.safeParse({
        ...validInput,
        floorsCount: 2,
        floors: [{ number: 1, rooms: [{ number: '101' }] }],
      }).success,
    ).toBe(false);
  });
});
