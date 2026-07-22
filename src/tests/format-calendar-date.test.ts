import { describe, expect, it } from "vitest";
import { formatCalendarDate } from "@/utils/formatCalendarDate";

describe("formatCalendarDate", () => {
  it("renders delivery dates in UTC instead of the viewer's local timezone", () => {
    const value = "2025-12-31T00:00:00.000Z";
    const options: Intl.DateTimeFormatOptions = {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    };

    expect(formatCalendarDate(value, "en-US", options)).toBe(
      new Intl.DateTimeFormat("en-US", {
        ...options,
        timeZone: "UTC",
      }).format(new Date(value)),
    );
  });
});
