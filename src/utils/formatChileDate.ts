const CHILE_TIME_ZONE = "America/Santiago";

export function formatChileDate(
  value: string | Date,
  options: Intl.DateTimeFormatOptions,
): string {
  return new Intl.DateTimeFormat("es-CL", {
    ...options,
    timeZone: CHILE_TIME_ZONE,
  }).format(new Date(value));
}
