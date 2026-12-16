// Refreshes the committed fallback for the contribution graph:
//   bun run contributions:snapshot
import { fetchCalendar } from "../src/lib/contributions";

const calendar = await fetchCalendar();
await Bun.write("src/data/contributions.json", JSON.stringify(calendar) + "\n");
console.log(`${calendar.total} contributions, ${calendar.weeks.length} weeks`);
