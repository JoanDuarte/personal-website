// Refreshes the committed fallback for the contribution graph:
//   GITHUB_TOKEN=$(gh auth token) bun run contributions:snapshot
import { getCalendar } from "../src/lib/contributions";

if (!process.env.GITHUB_TOKEN) throw new Error("set GITHUB_TOKEN, e.g. GITHUB_TOKEN=$(gh auth token)");
const calendar = await getCalendar();
await Bun.write("src/data/contributions.json", JSON.stringify(calendar) + "\n");
console.log(`${calendar.total} contributions, ${calendar.weeks.length} weeks`);
