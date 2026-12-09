import { createAdminClient } from "@/utils/supabase/server";

const TIME_ZONE = "Europe/Helsinki";

export interface MonthCount {
    year: number;
    month: number; // 1-12
    count: number;
}

export interface TypeShare {
    label: string;
    percent: number; // 0-100, rounded
}

export interface AlarmStats {
    alarmsThisYear: number;
    alarmsSamePeriodLastYear: number;
    daysSinceLastAlarm: number | null;
    averageResponsesPerAlarm: number | null; // last 12 months
    activeUsers: number; // users who responded to ACTIVE_MIN_ALARMS or more alarms in the last 12 months
    alarmsPerMonth: MonthCount[]; // the last 12 months, oldest first, current month last
    alarmTypes: TypeShare[]; // the most common incident types of the last 12 months, "Övrigt" last
    stationHoursPerDay: number | null; // average hours per day the station was staffed, last 12 months
}

const TOP_TYPES = 5;
const OTHER = "Övrigt";

// Incident type from the alarm text. SMS alarms read "Klass: <level> - <type>." where the
// type is optional; reinforcement requests start with "Typ av förstärkning".
// Without a type, a response level says nothing about the incident and counts as "Övrigt",
// while other classes (e.g. "Personsökaralarm") are kept as they are.
const RESPONSE_LEVELS = ["Litet Alarm", "Grundalarm", "Räddning"];

export const alarmType = (description: string | null): string => {
    const text = description?.trim() ?? "";

    if (text.startsWith("Typ av förstärkning")) return "Förstärkning";

    const alarmClass = text.match(/^Klass:\s*([^.;]+)/)?.[1].trim();
    if (!alarmClass) return OTHER;

    const [level, type] = alarmClass.split(/\s+-\s+/);

    if (type?.trim()) return type.trim();

    return RESPONSE_LEVELS.includes(level.trim()) ? OTHER : level.trim() || OTHER;
};

// Share of each type, the top ones by count and the rest folded into "Övrigt"
const typeShares = (descriptions: (string | null)[]): TypeShare[] => {
    if (descriptions.length === 0) return [];

    const counts = new Map<string, number>();
    for (const description of descriptions) {
        const type = alarmType(description);
        counts.set(type, (counts.get(type) ?? 0) + 1);
    }

    const ranked = [...counts.entries()]
        .filter(([type]) => type !== OTHER)
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "sv"));

    const top = ranked.slice(0, TOP_TYPES);
    const rest = descriptions.length - top.reduce((sum, [, count]) => sum + count, 0);
    const percent = (count: number) => Math.round((count / descriptions.length) * 100);

    const shares = top.map(([label, count]) => ({ label, percent: percent(count) }));
    if (rest > 0) shares.push({ label: OTHER, percent: percent(rest) });

    return shares;
};

// Calendar date of a moment in the station's time zone, so years, months and days
// switch at local midnight rather than UTC midnight.
const localDate = (date: Date) => {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(date);

    const get = (type: string) => Number(parts.find((part) => part.type === type)?.value);

    return { year: get("year"), month: get("month"), day: get("day") };
};

const daysBetween = (from: Date, to: Date) => {
    const a = localDate(from);
    const b = localDate(to);

    return Math.round((Date.UTC(b.year, b.month - 1, b.day) - Date.UTC(a.year, a.month - 1, a.day)) / 86_400_000);
};

const ACTIVE_MIN_ALARMS = 2;
const PAGE_SIZE = 1000; // PostgREST's default maximum rows per request

type AdminClient = ReturnType<typeof createAdminClient>;

// Fetches every row of a query in pages, so PostgREST's row limit never cuts a result short.
// The query must have a stable order.
const fetchAll = async <T>(
    page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>
): Promise<T[]> => {
    const rows: T[] = [];

    for (let from = 0; ; from += PAGE_SIZE) {
        const { data, error } = await page(from, from + PAGE_SIZE - 1);

        if (error) throw error;

        rows.push(...(data ?? []));

        if (!data || data.length < PAGE_SIZE) return rows;
    }
};

// All responses to the given alarms
const fetchResponses = async (supabase: AdminClient, alarmIds: number[]) => {
    if (alarmIds.length === 0) return [];

    return fetchAll<{ alarm_id: number; created_by: string }>((from, to) =>
        supabase
            .from("Responses")
            .select("alarm_id, created_by")
            .in("alarm_id", alarmIds)
            .order("id")
            .range(from, to)
    );
};

// The station's offset from UTC at a moment, in minutes (e.g. 120 for UTC+2)
const offsetMinutes = (date: Date) => {
    const name = new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, timeZoneName: "longOffset" })
        .formatToParts(date)
        .find((part) => part.type === "timeZoneName")?.value ?? "GMT";

    const match = name.match(/GMT([+-])(\d{2}):(\d{2})/);
    if (!match) return 0;

    return (match[1] === "-" ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3]));
};

// Local midnight on the first day of a month, as a moment in time
const startOfLocalMonth = (year: number, month: number) => {
    const utcMidnight = Date.UTC(year, month - 1, 1);

    return new Date(utcMidnight - offsetMinutes(new Date(utcMidnight)) * 60_000);
};

const STATION_OPEN = "active"; // someone unlocked the station
const STATION_CLOSED = "all-off"; // the last one left and locked up

// Average hours per day the station was staffed between `since` and `now`.
// The station is staffed from an "active" event to the next "all-off". Repeated events in a
// row change nothing, a session already open at `since` counts from `since`, and a session
// still open counts up to now.
const stationHoursPerDay = async (supabase: AdminClient, since: Date, now: Date) => {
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

export const getAlarmStats = async (now = new Date()): Promise<AlarmStats | null> => {
    try {
        const supabase = createAdminClient();
        const today = localDate(now);

        // Everything from the start of last year covers both "this year vs last year"
        // and the last 12 months. One day of margin for the UTC/local offset.
        const since = new Date(Date.UTC(today.year - 1, 0, 1) - 86_400_000).toISOString();

        const [{ data: alarms, error: alarmsError }, { data: latest, error: latestError }] = await Promise.all([
            supabase.from("Alarms").select("id, created_at, description").gte("created_at", since),
            supabase.from("Alarms").select("created_at").order("created_at", { ascending: false }).limit(1).maybeSingle(),
        ]);

        if (alarmsError) throw alarmsError;
        if (latestError) throw latestError;

        const dated = (alarms ?? []).map((alarm) => ({
            id: alarm.id as number,
            description: alarm.description as string | null,
            ...localDate(new Date(alarm.created_at)),
        }));

        const thisYear = dated.filter((alarm) => alarm.year === today.year);

        const samePeriodLastYear = dated.filter((alarm) =>
            alarm.year === today.year - 1 &&
            (alarm.month < today.month || (alarm.month === today.month && alarm.day <= today.day))
        );

        const alarmsPerMonth: MonthCount[] = [];

        for (let offset = 11; offset >= 0; offset--) {
            const monthIndex = today.month - 1 - offset; // may be negative: previous year
            const year = today.year + Math.floor(monthIndex / 12);
            const month = ((monthIndex % 12) + 12) % 12 + 1;

            alarmsPerMonth.push({
                year,
                month,
                count: dated.filter((alarm) => alarm.year === year && alarm.month === month).length,
            });
        }

        // The same window as the month chart: from the first day of the month 11 months ago
        const firstMonth = today.year * 12 + today.month - 12;
        const lastTwelveMonths = dated.filter((alarm) => alarm.year * 12 + alarm.month - 1 >= firstMonth);

        const firstMonthYear = Math.floor(firstMonth / 12);
        const windowStart = startOfLocalMonth(firstMonthYear, firstMonth - firstMonthYear * 12 + 1);

        const [responses, stationHours] = await Promise.all([
            fetchResponses(supabase, lastTwelveMonths.map((alarm) => alarm.id)),
            stationHoursPerDay(supabase, windowStart, now),
        ]);

        // A user is active after responding to at least ACTIVE_MIN_ALARMS alarms in the window.
        // Every response counts, "Far direkt" (negative minutes) included.
        const alarmsPerUser = new Map<string, Set<number>>();
        for (const response of responses) {
            const alarmIds = alarmsPerUser.get(response.created_by) ?? new Set<number>();
            alarmIds.add(response.alarm_id);
            alarmsPerUser.set(response.created_by, alarmIds);
        }
        const activeUsers = [...alarmsPerUser.values()].filter((ids) => ids.size >= ACTIVE_MIN_ALARMS).length;

        return {
            alarmsThisYear: thisYear.length,
            alarmsSamePeriodLastYear: samePeriodLastYear.length,
            daysSinceLastAlarm: latest ? daysBetween(new Date(latest.created_at), now) : null,
            averageResponsesPerAlarm: lastTwelveMonths.length > 0 ? responses.length / lastTwelveMonths.length : null,
            activeUsers,
            alarmsPerMonth,
            alarmTypes: typeShares(lastTwelveMonths.map((alarm) => alarm.description)),
            stationHoursPerDay: stationHours,
        };
    } catch (e) {
        console.error("Error in getAlarmStats:", e);
        return null;
    }
};
