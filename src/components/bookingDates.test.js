import { overlapsBooking, rentalDays } from './bookingDates';

test('allows returning on the next reservation start and starting on its return day', () => {
  const unavailable = [{ startDate: '2026-12-10', endDate: '2026-12-12' }];
  expect(overlapsBooking('2026-12-08', '2026-12-10', unavailable)).toBe(false);
  expect(overlapsBooking('2026-12-12', '2026-12-13', unavailable)).toBe(false);
  expect(overlapsBooking('2026-12-08', '2026-12-13', unavailable)).toBe(true);
});

test('counts calendar days across a month boundary and a daylight-saving transition', () => {
  expect(rentalDays('2026-10-30', '2026-11-02')).toBe(3);
  expect(rentalDays('2026-11-01', '2026-11-01')).toBe(0);
});
