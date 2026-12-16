import { expect, test } from "bun:test";
import { parseCalendar } from "./contributions";

const html = await Bun.file(new URL("./__fixtures__/github-contributions.html", import.meta.url)).text();

test("parses the yearly total and every day from GitHub's public contribution page", () => {
  const { total, weeks } = parseCalendar(html);
  const days = weeks.flat();
  expect(total).toBe(6397);
  expect(days).toHaveLength(368);
  expect(days.reduce((sum, d) => sum + d.count, 0)).toBe(total);
  expect(weeks).toHaveLength(53);
  expect(weeks.slice(0, -1).every((w) => w.length === 7)).toBe(true);
  expect(days[0]).toEqual({ date: "2025-12-14", count: 8, level: 1 });
  expect(days.find((d) => d.date === "2026-01-04")).toEqual({ date: "2026-01-04", count: 0, level: 0 });
  expect(days.at(-1)?.date).toBe("2026-12-16");
});

test("throws on a page without the calendar", () => {
  expect(() => parseCalendar("<html>rate limited</html>")).toThrow();
});
