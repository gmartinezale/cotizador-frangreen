export function formatCalendarDate(
  value: string | Date,
  locale: string,
  options: Intl.DateTimeFormatOptions,
): string {
  return new Intl.DateTimeFormat(locale, {
    ...options,
    // Delivery dates are calendar values, not instants in the viewer's timezone.
    timeZone: "UTC",
  }).format(new Date(value));
}
