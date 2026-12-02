import { brand, TOOLKIT_CATEGORIES } from "@/config/brand";
import { getToolkitArticles, getUpcomingLiveSessions } from "@/lib/data/content";

/** Everything the home page concepts show, from the same content as the live home page. */
export async function conceptData() {
  const [articles, sessions] = await Promise.all([
    brand.features.toolkit ? getToolkitArticles() : Promise.resolve([]),
    brand.features.meetingRoom ? getUpcomingLiveSessions() : Promise.resolve([]),
  ]);
  const areas = TOOLKIT_CATEGORIES.map((c) => ({
    ...c,
    count: articles.filter((a) => a.category === c.slug).length,
  }));
  return { areas, sessions: sessions.slice(0, 3), image: brand.hero.image! };
}

const SAST = "Africa/Johannesburg";

export function dayAndMonth(iso: string) {
  const d = new Date(iso);
  return {
    day: new Intl.DateTimeFormat("en-ZA", { day: "numeric", timeZone: SAST }).format(d),
    month: new Intl.DateTimeFormat("en-ZA", { month: "short", timeZone: SAST }).format(d),
    time: new Intl.DateTimeFormat("en-ZA", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: SAST }).format(d),
    weekday: new Intl.DateTimeFormat("en-ZA", { weekday: "long", timeZone: SAST }).format(d),
  };
}

/** The headline without the _accent_ underscores. */
export const plainHeadline = brand.hero.headline.replace(/_/g, "");
