const ONE_DAY_MS = 86400000;

export function todayDate() {
  const today = new Date();
  const localDate = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
  return localDate.toISOString().slice(0, 10);
}

export function rentalDays(startDate, endDate) {
  return (Date.parse(endDate) - Date.parse(startDate)) / ONE_DAY_MS;
}

export function overlapsBooking(startDate, endDate, unavailable) {
  return startDate < endDate && unavailable.some((range) => (
    range.startDate < range.endDate &&
    startDate < range.endDate &&
    range.startDate < endDate
  ));
}
