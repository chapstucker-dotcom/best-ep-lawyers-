export type AnnouncementFilter = "All" | "Event" | "Program" | "Resource";

type Announcement = {
  submission_type: Exclude<AnnouncementFilter, "All">;
  event_date: string | null;
  created_at: string;
};

export function elPasoDate(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Denver", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => parts.find(part => part.type === type)?.value;
  return [get("year"), get("month"), get("day")].join("-");
}

function validDate(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00Z");
  return !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value;
}

export function selectCommunityAnnouncements<T extends Announcement>(
  items: readonly T[], filter: AnnouncementFilter, today: string
): T[] {
  return items.filter(item =>
    (filter === "All" || item.submission_type === filter) &&
    (item.submission_type !== "Event" ||
      (validDate(item.event_date) && item.event_date >= today))
  ).sort((a, b) => {
    const aEvent = a.submission_type === "Event";
    const bEvent = b.submission_type === "Event";
    if (aEvent && bEvent)
      return a.event_date!.localeCompare(b.event_date!) ||
        b.created_at.localeCompare(a.created_at);
    if (aEvent !== bEvent) return aEvent ? -1 : 1;
    return b.created_at.localeCompare(a.created_at);
  });
}
