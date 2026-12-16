import snapshot from "@/data/contributions.json";

export type Day = { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 };
export type Calendar = { total: number; weeks: Day[][] };

const fallback = snapshot as Calendar;

const attr = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

// GitHub's public contribution page, the same calendar the profile shows,
// private contributions included. Throws when the markup does not parse.
export function parseCalendar(html: string): Calendar {
  const total = Number(html.match(/([\d,]+)\s+contributions?\s+in the last year/)?.[1]?.replaceAll(",", ""));
  if (!Number.isFinite(total)) throw new Error("no yearly total");

  const counts = new Map<string, number>();
  for (const [, id, text] of html.matchAll(/<tool-tip[^>]*\sfor="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
    counts.set(id, text.startsWith("No contributions") ? 0 : Number(text.match(/^[\d,]+/)?.[0].replaceAll(",", "")));
  }

  const days: Day[] = [];
  for (const [tag] of html.matchAll(/<td[^>]*\sdata-date="[^"]*"[^>]*>/g)) {
    const date = attr(tag, "data-date")!;
    const level = Number(attr(tag, "data-level"));
    const count = counts.get(attr(tag, "id") ?? "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !(level >= 0 && level <= 4) || !Number.isInteger(count)) {
      throw new Error(`bad day ${date}`);
    }
    days.push({ date, count: count!, level: level as Day["level"] });
  }
  if (days.length < 360) throw new Error(`only ${days.length} days`);

  days.sort((a, b) => a.date.localeCompare(b.date));
  const weeks: Day[][] = [];
  for (const day of days) {
    if (weeks.length === 0 || new Date(`${day.date}T00:00:00Z`).getUTCDay() === 0) weeks.push([]);
    weeks.at(-1)!.push(day);
  }
  return { total, weeks };
}

export async function fetchCalendar(): Promise<Calendar> {
  const res = await fetch("https://github.com/users/JoanDuarte/contributions", { next: { revalidate: 86400 } });
  if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
  return parseCalendar(await res.text());
}

// If GitHub fails or its markup changes, the page renders the committed snapshot.
export async function getCalendar(): Promise<Calendar> {
  try {
    return await fetchCalendar();
  } catch {
    return fallback;
  }
}

const fmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export function dayLabel({ date, count }: Day): string {
  const when = fmt.format(new Date(`${date}T00:00:00Z`));
  if (count === 0) return `No contributions on ${when}`;
  return `${count} contribution${count === 1 ? "" : "s"} on ${when}`;
}
