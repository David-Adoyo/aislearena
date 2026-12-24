import { describe, expect, it } from "vitest";
import { daysBetween, monthGrid, parseMonth, shiftMonth, todayIn } from "@/lib/calendar";

describe("availability calendar helpers", () => {
  it("lays out a month Monday-first with blanks around it", () => {
    const g = monthGrid(2027, 2); // 1 Feb 2027 is a Monday
    expect(g[0]?.[0]).toBe("2027-02-01");
    expect(g.flat().filter(Boolean)).toHaveLength(28);
    const m = monthGrid(2027, 3); // 1 Mar 2027 is a Monday too; 31 Mar a Wednesday
    expect(m.at(-1)!.slice(3).every((d) => d === null)).toBe(true);
    expect(monthGrid(2026, 12)[0]?.slice(0, 1)).toEqual([null]); // 1 Dec 2026 is a Tuesday
  });
  it("parses and shifts months safely", () => {
    expect(parseMonth("2027-03", "2026-12-24")).toEqual({ y: 2027, m: 3 });
    expect(parseMonth("2027-13", "2026-12-24")).toEqual({ y: 2026, m: 12 });
    expect(parseMonth("'; drop", "2026-12-24")).toEqual({ y: 2026, m: 12 });
    expect(shiftMonth(2026, 12, 1)).toEqual({ y: 2027, m: 1 });
    expect(shiftMonth(2027, 1, -1)).toEqual({ y: 2026, m: 12 });
  });
  it("expands day ranges with limits", () => {
    expect(daysBetween("2027-02-27", "2027-03-02")).toEqual(["2027-02-27", "2027-02-28", "2027-03-01", "2027-03-02"]);
    expect(daysBetween("2027-03-02", "2027-03-01")).toBeNull();
    expect(daysBetween("2027-01-01", "2027-12-31")).toBeNull();
    expect(daysBetween("bad", "2027-01-01")).toBeNull();
  });
  it("uses the local date in Nairobi", () => {
    expect(todayIn("Africa/Nairobi", new Date("2026-12-24T22:30:00Z"))).toBe("2026-12-25");
  });
});
