import { describe, expect, it } from "vitest";
import { addDays, daysBetween, lastFullWeekStart, todayIST } from "@/lib/dates";

describe("dates", () => {
  it("uses the India calendar day, not UTC", () => {
    expect(todayIST(new Date("2026-01-01T18:29:00Z"))).toBe("2026-01-01");
    expect(todayIST(new Date("2026-01-01T18:30:00Z"))).toBe("2026-01-02");
  });
  it("adds days and counts days across a year end", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(daysBetween("2026-12-28", "2027-01-04")).toBe(7);
  });
  it("finds the Monday of the last full week", () => {
    expect(lastFullWeekStart("2026-12-28")).toBe("2026-12-21"); // Monday
    expect(lastFullWeekStart("2026-12-31")).toBe("2026-12-21"); // Thursday
    expect(lastFullWeekStart("2027-01-03")).toBe("2026-12-21"); // Sunday
  });
});
