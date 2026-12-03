import { bookingsListSchema } from './bookings-list.dto.js';

describe('bookingsListSchema', () => {
  it('accepts the upcoming filter and an inclusive calendar date range', () => {
    expect(bookingsListSchema.parse({ status: 'upcoming', dateFrom: '2027-03-01', dateTo: '2027-03-31' }))
      .toMatchObject({ status: 'upcoming', dateFrom: '2027-03-01', dateTo: '2027-03-31' });
  });

  it('rejects invalid dates and a reversed date range', () => {
    expect(bookingsListSchema.safeParse({ dateFrom: '2027-02-30' }).success).toBe(false);
    expect(bookingsListSchema.safeParse({ dateFrom: '2027-04-01', dateTo: '2027-03-31' }).success).toBe(false);
  });
});
