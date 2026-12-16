import snapshot from "@/data/contributions.json";

export type Day = { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 };
export type Calendar = { total: number; weeks: Day[][] };

const LEVELS = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 } as const;

const QUERY = `query{user(login:"JoanDuarte"){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}}}}`;

type Response = {
  data?: {
    user?: {
      contributionsCollection: {
        contributionCalendar: {
          totalContributions: number;
          weeks: { contributionDays: { date: string; contributionCount: number; contributionLevel: keyof typeof LEVELS }[] }[];
        };
      };
    };
  };
};

// GitHub GraphQL needs a token even for public data. Without GITHUB_TOKEN, or if
// GitHub fails, the page renders the committed snapshot instead of failing the build.
export async function getCalendar(): Promise<Calendar> {
  const token = process.env.GITHUB_TOKEN;
  if (!token) return snapshot as Calendar;
  try {
    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ query: QUERY }),
      next: { revalidate: 21600 },
    });
    const json = (await res.json()) as Response;
    const cal = json.data?.user?.contributionsCollection.contributionCalendar;
    if (!res.ok || !cal) return snapshot as Calendar;
    return {
      total: cal.totalContributions,
      weeks: cal.weeks.map((w) =>
        w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount, level: LEVELS[d.contributionLevel] }))
      ),
    };
  } catch {
    return snapshot as Calendar;
  }
}

const fmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export function dayLabel({ date, count }: Day): string {
  const when = fmt.format(new Date(`${date}T00:00:00Z`));
  if (count === 0) return `No contributions on ${when}`;
  return `${count} contribution${count === 1 ? "" : "s"} on ${when}`;
}
