import { AdminClient, fetchAll } from "./fetch";

const STATION_OPEN = "active"; // someone unlocked the station
const STATION_CLOSED = "all-off"; // the last one left and locked up

// Average hours per day the station was staffed between `since` and `now`.
// The station is staffed from an "active" event to the next "all-off". Repeated events in a
// row change nothing, a session already open at `since` counts from `since`, and a session
// still open counts up to now.
export const stationHoursPerDay = async (supabase: AdminClient, since: Date, now: Date) => {
    const stationEvents = () =>
        supabase
            .from("Log")
            .select("created_at, message")
            .eq("category", "station-event")
            .in("message", [STATION_OPEN, STATION_CLOSED]);

    const [{ data: before, error }, events] = await Promise.all([
        stationEvents().lt("created_at", since.toISOString()).order("created_at", { ascending: false }).limit(1).maybeSingle(),
        fetchAll<{ created_at: string; message: string }>((from, to) =>
            stationEvents()
                .gte("created_at", since.toISOString())
                .lte("created_at", now.toISOString())
                .order("created_at")
                .order("id")
                .range(from, to)
        ),
    ]);

    if (error) throw error;

    let openedAt: number | null = before?.message === STATION_OPEN ? since.getTime() : null;
    let staffedMs = 0;

    for (const event of events) {
        const at = new Date(event.created_at).getTime();

        if (event.message === STATION_OPEN && openedAt === null) {
            openedAt = at;
        } else if (event.message === STATION_CLOSED && openedAt !== null) {
            staffedMs += at - openedAt;
            openedAt = null;
        }
    }

    if (openedAt !== null) staffedMs += now.getTime() - openedAt;

    const days = (now.getTime() - since.getTime()) / 86_400_000;

    return days > 0 ? staffedMs / 3_600_000 / days : null;
};
